import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import type { Prisma } from '@prisma/client';
import { CheckInStatus } from '@reform/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';
import { MonitorGateway } from '../monitor/monitor.gateway';
import { PassesService } from '../passes/passes.service';
import { CheckInsService } from './check-ins.service';

// Üres, ideiglenes PostgreSQL a 127.0.0.1:58779 címen, postgres felhasználóval:
// CHECKINS_TEST_POSTGRES=1 npm -w @reform/api test -- check-ins.postgres
// A teszt saját sémát használ, a környezet adatbázis-URL-jeit nem veszi át.
describe.runIf(process.env.CHECKINS_TEST_POSTGRES === '1')('TICKET-79 – PostgreSQL', () => {
  const schema = 'checkins_' + randomUUID().replaceAll('-', '');
  const url = `postgresql://postgres@127.0.0.1:58779/postgres?schema=${schema}`;
  const db = new PrismaService({ datasourceUrl: url });
  const peer = new PrismaService({ datasourceUrl: url });
  const monitor = new MonitorGateway(new AuthService(db, new JwtService()));
  const greeting = vi.spyOn(monitor, 'emitCheckInResult');
  const first = new CheckInsService(db, monitor);
  const second = new CheckInsService(peer, monitor);
  const staff = 'recepcio';

  beforeAll(async () => {
    execFileSync(process.execPath, [require.resolve('prisma'), 'db', 'push', '--skip-generate'], {
      env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    });
    await db.user.create({ data: { id: staff, name: 'Teszt', email: 'test@example.invalid' } });
    await peer.$connect();
  }, 30_000);

  afterAll(async () => {
    try {
      await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    } finally {
      await Promise.all([db.$disconnect(), peer.$disconnect()]);
    }
  });

  beforeEach(() => {
    greeting.mockClear();
  });

  async function guestWith(kind: 'tagság' | 'korlátlan bérlet' | 'kezelés') {
    const guest = await db.guest.create({
      data: { barcode: randomUUID(), firstName: 'Anna', lastName: 'Teszt' },
    });
    const guestId = guest.id;
    const startDate = new Date(Date.now() - 86_400_000);
    if (kind === 'tagság') {
      await db.membership.create({ data: { guestId, startDate, monthlyFeeHuf: 15000 } });
    } else {
      const treatment = kind === 'kezelés';
      const service = await db.service.create({
        data: { name: kind, category: treatment ? 'COSMETIC' : 'CIRCUIT' },
      });
      const type = treatment ? 'OCCASION_BASED' : 'TIME_BASED';
      const totalPasses = treatment ? 1 : null;
      const serviceId = service.id;
      const template = await db.passTemplate.create({
        data: { serviceId, name: kind, type, totalPasses, durationDays: 30, price: 0 },
      });
      await db.guestPass.create({
        data: {
          guestId, serviceId, type, totalPasses, remainingPasses: totalPasses,
          priceHuf: 0, passTemplateId: template.id, startDate,
          expirationDate: new Date(Date.now() + 29 * 86_400_000),
        },
      });
    }
    return guest;
  }

  // Az első INSERT-et feltartjuk, amíg mindkét kérés zárra vár. Javítás nélkül
  // mindkettő beszúrna, javítással a második még a vendégsornál várakozik.
  async function waitForScans(tx: Prisma.TransactionClient, count: number) {
    await vi.waitFor(async () => {
      const [row] = await tx.$queryRaw<{ waiting: number }[]>`
        SELECT count(DISTINCT pid)::int AS waiting FROM pg_locks
        WHERE NOT granted AND pid IN (
          SELECT pid FROM pg_locks WHERE relation = 'guests'::regclass
        )`;
      expect(row.waiting).toBe(count);
    }, { timeout: 2500 });
  }

  async function overlap<T>(start: () => Promise<T>) {
    let pending: Promise<T> | undefined;
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`LOCK TABLE "visits" IN SHARE MODE`;
      pending = start();
      await waitForScans(tx, 2);
    });
    if (!pending) throw new Error('A beolvasások nem indultak el.');
    return pending;
  }

  it.each(['tagság', 'korlátlan bérlet'] as const)('%s – egy érkezés, egy üdvözlés', async (kind) => {
    const { id: guestId, barcode } = await guestWith(kind);
    const results = await overlap(() => Promise.all([
      first.processBarcodeCheckIn({ barcode }, staff),
      second.processBarcodeCheckIn({ barcode }, staff),
    ]));
    expect.soft(results.map((r) => r.status).sort()).toEqual(['DUPLICATE_SCAN', 'SUCCESS']);
    expect.soft(results[0].checkInId).toBe(results[1].checkInId);
    expect.soft(await db.visit.count({ where: { guestId } })).toBe(1);
    expect.soft(await db.loggedCheckIn.count({ where: { guestId } })).toBe(1);
    expect(greeting).toHaveBeenCalledTimes(1);
    expect(greeting.mock.calls[0][0].status).toBe(CheckInStatus.SUCCESS);

    const forced = await second.processBarcodeCheckIn({ barcode, forceDuplicate: true }, staff);
    expect(forced.status).toBe(CheckInStatus.SUCCESS);
    expect(await db.visit.count({ where: { guestId } })).toBe(2);
    expect(greeting).toHaveBeenCalledTimes(2);
  });

  it('ugyanaz az offline tétel párhuzamosan és tíz másodperc után is visszajátszható', async () => {
    const { id: guestId, barcode } = await guestWith('tagság');
    const item = { barcode, idempotencyKey: randomUUID(), scannedAt: new Date().toISOString() };
    const batch = { items: [item] };
    const [a, b] = await overlap(() => Promise.all([
      first.syncOfflineScans(batch, staff), second.syncOfflineScans(batch, staff),
    ]));
    await db.loggedCheckIn.updateMany({
      where: { guestId }, data: { createdAt: new Date(Date.now() - 15_000) },
    });
    const repeat = await second.syncOfflineScans(batch, staff);
    const direct = await first.processBarcodeCheckIn({ ...item, forceDuplicate: true }, staff);
    for (const result of [...a.results, ...b.results, ...repeat.results, direct]) {
      expect.soft(result.status).toBe(CheckInStatus.SUCCESS);
      expect.soft(result.checkInId).toBe(direct.checkInId);
    }
    expect(await db.visit.count({ where: { guestId } })).toBe(1);
    expect(greeting).toHaveBeenCalledTimes(1);
    expect((await first.processBarcodeCheckIn({ barcode }, staff)).status).toBe(CheckInStatus.SUCCESS);
  });

  it('egy zárolt vendég mellett a másik vendég azonnal beléphet', async () => {
    const a = await guestWith('tagság');
    const b = await guestWith('tagság');
    let waiting;
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM guests WHERE id = ${a.id} FOR UPDATE`;
      waiting = first.processBarcodeCheckIn({ barcode: a.barcode }, staff);
      await waitForScans(tx, 1);
      const result = await second.processBarcodeCheckIn({ barcode: b.barcode }, staff);
      expect(result.status).toBe(CheckInStatus.SUCCESS);
    });
    await expect(waiting).resolves.toMatchObject({ status: CheckInStatus.SUCCESS });
  });

  it('az offline sor második, külön kulcsú duplázása később sem válik belépéssé', async () => {
    const { id: guestId, barcode } = await guestWith('korlátlan bérlet');
    const items = [1, 2].map(() => ({
      barcode, idempotencyKey: randomUUID(), scannedAt: new Date().toISOString(),
    }));
    const initial = await first.syncOfflineScans({ items }, staff);
    await db.loggedCheckIn.updateMany({
      where: { guestId }, data: { createdAt: new Date(Date.now() - 15_000) },
    });
    const replay = await second.syncOfflineScans({ items }, staff);
    for (const batch of [initial, replay]) {
      expect(batch.results.map((r) => r.status)).toEqual(['SUCCESS', 'DUPLICATE_SCAN']);
    }
    expect(await db.visit.count({ where: { guestId } })).toBe(1);
    expect(greeting).toHaveBeenCalledTimes(1);
  });

  it('azonos vonalkód másik stúdióban külön vendég, idegen kulcs nem játszható vissza', async () => {
    const { barcode } = await guestWith('tagság');
    const studioId = 'masik';
    const data = { barcode, studioId, firstName: 'Éva', lastName: 'Teszt' };
    await db.guest.create({
      data: { ...data, memberships: { create: { studioId, startDate: new Date(), monthlyFeeHuf: 100 } } },
    });
    const dto = { barcode, idempotencyKey: randomUUID() };
    const original = await first.processBarcodeCheckIn(dto, staff);
    await expect(second.processBarcodeCheckIn(dto, staff, studioId))
      .rejects.toMatchObject({ code: 'COMMON.CONFLICT' });
    const other = await second.processBarcodeCheckIn({ barcode }, staff, studioId);
    expect(other.status).toBe(CheckInStatus.SUCCESS);
    expect(other.guestId).not.toBe(original.guestId);
  });

  it('TICKET-39 – két választás, egy utolsó alkalom, egyetlen jóváírás', async () => {
    const { id: guestId, barcode } = await guestWith('kezelés');
    const pass = await db.guestPass.findFirstOrThrow({ where: { guestId } });
    const scans = await Promise.all([first, second].map((api) =>
      api.processBarcodeCheckIn({ barcode }, staff),
    ));
    for (const scan of scans) expect(scan.status).toBe(CheckInStatus.TREATMENT_SELECTION_REQUIRED);
    expect(greeting).not.toHaveBeenCalled();
    expect(await db.passUsageLog.count({ where: { guestId } })).toBe(0);
    expect(await db.visit.count({ where: { guestId } })).toBe(0);
    const balance = () => db.guestPass.findUniqueOrThrow({ where: { id: pass.id } });
    expect((await balance()).remainingPasses).toBe(1);
    if (!pass.serviceId) throw new Error('Hiányzó kezelés.');
    const result = await new PassesService(db, monitor).deductTreatmentUsage(
      { guestId, serviceId: pass.serviceId, passId: pass.id }, staff,
    );
    expect(result.status).toBe(CheckInStatus.SUCCESS);
    expect(greeting).toHaveBeenCalledTimes(1);
    expect(await db.visit.count({ where: { guestId } })).toBe(1);
    expect(await db.passUsageLog.count({ where: { guestId, delta: -1 } })).toBe(1);
    expect(await balance()).toMatchObject({ remainingPasses: 0, isActive: false });
    const { checkInId } = result;
    if (!checkInId) throw new Error('Hiányzó belépés.');
    const revocations = await Promise.allSettled([first, second].map((api) =>
      api.revokeCheckIn(checkInId, staff),
    ));
    expect(revocations.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(revocations).toContainEqual(expect.objectContaining({
      status: 'rejected', reason: expect.objectContaining({ code: 'CHECKIN.NOT_REVOCABLE' }),
    }));
    expect(await balance()).toMatchObject({ remainingPasses: 1, isActive: true });
    expect(await db.visit.count({ where: { guestId } })).toBe(0);
    expect(await db.passUsageLog.count({ where: { guestId, reversedAt: { not: null } } })).toBe(1);
  });
});
