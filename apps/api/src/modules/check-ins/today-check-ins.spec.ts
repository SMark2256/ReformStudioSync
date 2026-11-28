import { CheckInStatus } from '@reform/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckInsService } from './check-ins.service';

/** TICKET-18: a napi lista a `CHECKIN_OVERRIDE` auditból jelöli a kivételes beengedést. */
describe('Mai beléptetések: kivételes beengedés jelölése (TICKET-18)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let prismaMock: any;
  let service: CheckInsService;

  const log = (id: string) => ({
    id,
    studioId: 'default-studio',
    guestId: `guest-${id}`,
    guestPassId: null,
    visitType: 'CIRCUIT_TRAINING',
    userId: 'staff-1',
    status: 'SUCCESS',
    reason: null,
    createdAt: new Date(),
    guest: { lastName: 'Kovács', firstName: 'Anna', barcode: '100001' },
    guestPass: null,
    user: { name: 'Recepciós' },
  });

  beforeEach(() => {
    prismaMock = {
      loggedCheckIn: { findMany: vi.fn() },
      auditLog: { findMany: vi.fn().mockResolvedValue([]) },
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    service = new CheckInsService(prismaMock, {} as any);
  });

  it('csak az auditban szereplő beléptetés kap `overridden` jelölést, egyetlen audit-lekérdezéssel', async () => {
    prismaMock.loggedCheckIn.findMany.mockResolvedValue([log('ci-1'), log('ci-2')]);
    prismaMock.auditLog.findMany.mockResolvedValue([{ entityId: 'ci-2' }]);

    const list = await service.listTodayCheckIns();

    expect(prismaMock.auditLog.findMany).toHaveBeenCalledTimes(1);
    expect(prismaMock.auditLog.findMany.mock.calls[0][0].where).toMatchObject({
      action: 'CHECKIN_OVERRIDE',
      entityType: 'LoggedCheckIn',
      entityId: { in: ['ci-1', 'ci-2'] },
    });
    expect(list.map((l) => [l.id, l.overridden])).toEqual([
      ['ci-1', undefined],
      ['ci-2', true],
    ]);
    expect(list[1].status).toBe(CheckInStatus.SUCCESS);
  });

  it('üres napnál nincs audit-lekérdezés', async () => {
    prismaMock.loggedCheckIn.findMany.mockResolvedValue([]);
    expect(await service.listTodayCheckIns()).toEqual([]);
    expect(prismaMock.auditLog.findMany).not.toHaveBeenCalled();
  });
});
