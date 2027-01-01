import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { PaymentMethod } from '@reform/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service';
import { FinanceService } from './finance.service';

// Üres, ideiglenes PostgreSQL a 127.0.0.1:58779 címen, postgres felhasználóval:
// TEST_POSTGRES=1 npm -w @reform/api test -- payment-replay.postgres
// A teszt saját sémát használ, a környezet adatbázis-URL-jeit nem veszi át.
describe.runIf(process.env.TEST_POSTGRES === '1')('TICKET-80 – befizetés, PostgreSQL', () => {
  const schema = 'payments_' + randomUUID().replaceAll('-', '');
  const url = `postgresql://postgres@127.0.0.1:58779/postgres?schema=${schema}`;
  const db = new PrismaService({ datasourceUrl: url });
  const peer = new PrismaService({ datasourceUrl: url });
  const first = new FinanceService(db);
  const second = new FinanceService(peer);
  const staff = 'recepcio';
  const FEE = 22000;
  let serviceId = '';

  beforeAll(async () => {
    execFileSync(process.execPath, [require.resolve('prisma'), 'migrate', 'deploy'], {
      env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    });
    await db.user.create({ data: { id: staff, name: 'Teszt', email: 'test@example.invalid' } });
    serviceId = (await db.service.create({ data: { name: 'Próba', category: 'CIRCUIT' } })).id;
    await peer.$connect();
  }, 60_000);

  afterAll(async () => {
    try {
      await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await Promise.all([db.$disconnect(), peer.$disconnect()]);
    }
  });

  /** Egy vendég egy nyitott havi tagdíjjal, és a rá szóló befizetés. */
  async function newPayment(amountHuf: number) {
    const guest = await db.guest.create({
      data: { barcode: randomUUID(), firstName: 'Anna', lastName: 'Teszt' },
    });
    const membership = await db.membership.create({
      data: { guestId: guest.id, serviceId, monthlyFeeHuf: FEE, startDate: new Date() },
    });
    const due = await db.membershipDue.create({
      data: { membershipId: membership.id, period: '2026-12', dueDate: new Date(), amountHuf: FEE },
    });
    return {
      guestId: guest.id,
      amountHuf,
      paymentMethod: PaymentMethod.CASH,
      membershipDueId: due.id,
      operationKey: randomUUID(),
    };
  }

  async function booked(payment: { guestId: string; membershipDueId: string }) {
    const [payments, due] = await Promise.all([
      db.payment.findMany({
        where: { guestId: payment.guestId, isCancelled: false },
        include: { allocations: true },
      }),
      db.membershipDue.findUniqueOrThrow({ where: { id: payment.membershipDueId } }),
    ]);
    return {
      payments: payments.length,
      allocations: payments.flatMap((p) => p.allocations).length,
      revenue: payments.reduce((sum, p) => sum + Number(p.amount), 0),
      duePaid: due.paidAmountHuf,
    };
  }

  it('párhuzamos és ismételt részbefizetés: egy tétel, a tagdíj egyszer csökken', async () => {
    const payment = await newPayment(10000);
    const results = await Promise.all(
      [first, second, first, second].map((api) => api.recordPayment(payment, staff)),
    );
    const repeat = await second.recordPayment(payment, staff);
    for (const result of [...results, repeat]) expect(result).toEqual(results[0]);
    expect(repeat).toMatchObject({
      amount: 10000, membershipDueId: payment.membershipDueId, membershipPeriod: '2026-12',
    });
    expect(await booked(payment)).toEqual({
      payments: 1, allocations: 1, revenue: 10000, duePaid: 10000,
    });
  });

  it('két külön befizetés két tétel; kulcs nélkül (régi kliens) is működik', async () => {
    const payment = await newPayment(10000);
    await first.recordPayment(payment, staff);
    await first.recordPayment({ ...payment, operationKey: undefined }, staff);
    expect(await booked(payment)).toMatchObject({ payments: 2, revenue: 20000, duePaid: 20000 });
  });

  it('más tartalommal vagy sztornó után a kulcs nem használható, és nem könyvel', async () => {
    const payment = await newPayment(10000);
    const { id } = await first.recordPayment(payment, staff);
    await expect(
      second.recordPayment({ ...payment, amountHuf: 12000 }, staff),
    ).rejects.toMatchObject({ code: 'PAYMENT.ALREADY_RECORDED' });
    expect(await booked(payment)).toMatchObject({ payments: 1, duePaid: 10000 });

    await first.cancelPayment(id, 'próba', undefined, staff);
    await expect(second.recordPayment(payment, staff)).rejects.toMatchObject({
      code: 'PAYMENT.ALREADY_RECORDED',
    });
    expect(await booked(payment)).toMatchObject({ payments: 0, revenue: 0, duePaid: 0 });
  });
});
