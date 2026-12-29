import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { PaymentMethod } from '@reform/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service';
import { FinanceService } from '../finance/finance.service';
import type { MonitorGateway } from '../monitor/monitor.gateway';
import { PassesService } from './passes.service';

// Üres, ideiglenes PostgreSQL a 127.0.0.1:58779 címen, postgres felhasználóval:
// TEST_POSTGRES=1 npm -w @reform/api test -- pass-sale.postgres
// A teszt saját sémát használ, a környezet adatbázis-URL-jeit nem veszi át.
describe.runIf(process.env.TEST_POSTGRES === '1')('TICKET-80 – PostgreSQL', () => {
  const schema = 'sales_' + randomUUID().replaceAll('-', '');
  const url = `postgresql://postgres@127.0.0.1:58779/postgres?schema=${schema}`;
  const db = new PrismaService({ datasourceUrl: url });
  const peer = new PrismaService({ datasourceUrl: url });
  const monitor = {} as MonitorGateway;
  const first = new PassesService(db, monitor);
  const second = new PassesService(peer, monitor);
  const staff = 'recepcio';
  const PRICE = 6500;
  let passTemplateId = '';

  beforeAll(async () => {
    // A valódi migrációk futnak le, nem a séma: így az új oszlop és index is ellenőrzött.
    execFileSync(process.execPath, [require.resolve('prisma'), 'migrate', 'deploy'], {
      env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    });
    await db.user.create({ data: { id: staff, name: 'Teszt', email: 'test@example.invalid' } });
    const service = await db.service.create({ data: { name: 'Próba', category: 'BODY_SHAPING' } });
    const template = await db.passTemplate.create({
      data: { serviceId: service.id, name: 'Próbajegy', type: 'OCCASION_BASED', totalPasses: 1, durationDays: 1, price: PRICE },
    });
    passTemplateId = template.id;
    await peer.$connect();
  }, 60_000);

  afterAll(async () => {
    try {
      await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await Promise.all([db.$disconnect(), peer.$disconnect()]);
    }
  });

  async function newSale(over: { paidAmount?: number } = {}) {
    const guest = await db.guest.create({
      data: { barcode: randomUUID(), firstName: 'Anna', lastName: 'Teszt' },
    });
    return {
      guestId: guest.id,
      passTemplateId,
      paymentMethod: PaymentMethod.CASH,
      operationKey: randomUUID(),
      ...over,
    };
  }

  async function booked(guestId: string) {
    const [passes, payments, logs] = await Promise.all([
      db.guestPass.count({ where: { guestId } }),
      db.payment.findMany({ where: { guestId, isCancelled: false }, include: { allocations: true } }),
      db.passUsageLog.count({ where: { guestId, delta: { gt: 0 } } }),
    ]);
    return {
      passes,
      logs,
      payments: payments.length,
      allocations: payments.flatMap((p) => p.allocations).length,
      revenue: payments.reduce((sum, p) => sum + Number(p.amount), 0),
    };
  }

  it('párhuzamos és ismételt kérés: egy jegy, egy befizetés, 6 500 Ft', async () => {
    const sale = await newSale();
    const results = await Promise.all(
      [first, second, first, second].map((api) => api.sellPass(sale, staff)),
    );
    const repeat = await second.sellPass(sale, staff);
    for (const result of [...results, repeat]) {
      expect(result.paymentId).toBe(results[0].paymentId);
      expect(result.pass.id).toBe(results[0].pass.id);
      expect(result.amount).toBe(PRICE);
    }
    expect(await booked(sale.guestId)).toEqual({
      passes: 1, payments: 1, allocations: 1, logs: 1, revenue: PRICE,
    });
  });

  it('két külön vásárlás: 13 000 Ft; kulcs nélkül (régi kliens) is működik', async () => {
    const sale = await newSale();
    await first.sellPass(sale, staff);
    await first.sellPass({ ...sale, operationKey: undefined }, staff);
    expect(await booked(sale.guestId)).toMatchObject({ passes: 2, payments: 2, revenue: 2 * PRICE });
  });

  it('ugyanaz a kulcs más tartalommal: elutasítva, új könyvelés nélkül', async () => {
    const sale = await newSale();
    await first.sellPass(sale, staff);
    await expect(
      second.sellPass({ ...sale, paymentMethod: PaymentMethod.POS_CARD }, staff),
    ).rejects.toMatchObject({ code: 'PASS.SALE_ALREADY_RECORDED' });
    expect(await booked(sale.guestId)).toMatchObject({ passes: 1, payments: 1, revenue: PRICE });
  });

  it('részletfizetés ismétlése után a hátralék, sztornó után a kassza is helyes', async () => {
    const sale = await newSale({ paidAmount: 2000 });
    const original = await first.sellPass(sale, staff);
    const repeat = await second.sellPass(sale, staff);
    expect(original.pass.debtHuf).toBe(4500);
    expect(repeat.pass.debtHuf).toBe(4500);
    expect(await booked(sale.guestId)).toMatchObject({ payments: 1, revenue: 2000 });

    await new FinanceService(db).cancelPayment(original.paymentId, 'próba', undefined, staff);
    const afterCancel = await first.sellPass(sale, staff);
    expect(afterCancel.paymentId).toBe(original.paymentId);
    expect(afterCancel.pass.cancelledAt).toBeTruthy();
    expect(await booked(sale.guestId)).toMatchObject({ passes: 1, payments: 0, revenue: 0 });
  });
});
