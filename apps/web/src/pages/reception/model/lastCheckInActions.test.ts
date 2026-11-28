import { CheckInResultPayload, CheckInStatus } from '@reform/shared';
import { describe, expect, it } from 'vitest';
import { deniedReasonCodes, lastCheckInPrimaryAction } from './lastCheckInActions';

const checkIn = (over: Partial<CheckInResultPayload>): CheckInResultPayload => ({
  status: CheckInStatus.DENIED,
  barcode: '100001',
  guestName: 'Kovács Anna',
  warnings: [],
  timestamp: '2026-11-28T09:00:00.000Z',
  ...over,
});

describe('az utoljára azonosított vendég gyorsgombjai (TICKET-18)', () => {
  it('tartozás miatti elutasításnál a Befizetés az elsődleges', () => {
    const res = checkIn({
      deniedReasonCode: 'DUES_OVERDUE',
      debtReasons: ['DUES_OVERDUE', 'PASS_DEBT'],
      overdueAmountHuf: 22000,
    });
    expect(lastCheckInPrimaryAction(res)).toBe('payment');
    expect(deniedReasonCodes(res)).toEqual(['DUES_OVERDUE', 'PASS_DEBT']);
  });

  it('lejárt bérlet és tagdíj-elmaradás egyszerre: a Befizetés az elsődleges', () => {
    const res = checkIn({ deniedReasonCode: 'PASS_EXPIRED', overdueAmountHuf: 10000 });
    expect(lastCheckInPrimaryAction(res)).toBe('payment');
    expect(deniedReasonCodes(res)).toEqual(['PASS_EXPIRED']);
  });

  it('lejárt vagy hiányzó bérletnél az Új bérlet az elsődleges', () => {
    expect(lastCheckInPrimaryAction(checkIn({ deniedReasonCode: 'PASS_EXPIRED' }))).toBe('sell');
    expect(lastCheckInPrimaryAction(checkIn({ deniedReasonCode: 'NO_PASS' }))).toBe('sell');
  });

  it('csak kezelésre szóló bérletnél az Alkalom levonása, sikeres belépésnél nincs elsődleges', () => {
    expect(
      lastCheckInPrimaryAction(checkIn({ status: CheckInStatus.TREATMENT_SELECTION_REQUIRED })),
    ).toBe('deduct');
    expect(lastCheckInPrimaryAction(checkIn({ status: CheckInStatus.SUCCESS }))).toBeNull();
  });

  it('okkód nélküli (régi) elutasításnál nincs okcímke', () => {
    expect(deniedReasonCodes(checkIn({ reason: 'Nincs érvényes bérlet.' }))).toEqual([]);
  });
});
