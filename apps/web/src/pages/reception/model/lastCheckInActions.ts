import {
  CheckInResultPayload,
  CheckInStatus,
  type ArrivalDeniedReason,
} from '@reform/shared';

/** Az utoljára azonosított vendég kártyájának elsődleges gyorsgombja (TICKET-18). */
export type LastCheckInPrimaryAction = 'payment' | 'sell' | 'deduct' | null;

/** Van-e a vendégnek a recepciónak jelzett tartozása (a szerver adja az összegeket). */
export function hasCheckInDebt(checkIn: CheckInResultPayload): boolean {
  return (
    (checkIn.overdueAmountHuf ?? 0) > 0 ||
    (checkIn.passDebtHuf ?? 0) > 0 ||
    !!checkIn.passDebtUnknown
  );
}

/**
 * Az ok szerinti elsődleges művelet: tartozásnál a Befizetés (több ok esetén is), más okú
 * elutasításnál az Új bérlet, csak kezelésre szóló bérletnél az Alkalom levonása.
 */
export function lastCheckInPrimaryAction(
  checkIn: CheckInResultPayload,
): LastCheckInPrimaryAction {
  if (checkIn.status === CheckInStatus.TREATMENT_SELECTION_REQUIRED) {
    return 'deduct';
  }
  if (checkIn.status !== CheckInStatus.DENIED) return null;
  return hasCheckInDebt(checkIn) ? 'payment' : 'sell';
}

/**
 * Az elutasítás okai a kártyán: tartozásnál a szerver összes tartozási oka, különben az okkód.
 * Üres, ha a szerver nem küldött okkódot (pl. régi válasz); ekkor csak a szöveges ok látszik.
 */
export function deniedReasonCodes(
  checkIn: CheckInResultPayload,
): ArrivalDeniedReason[] {
  if (checkIn.status !== CheckInStatus.DENIED) return [];
  if (checkIn.debtReasons?.length) return checkIn.debtReasons;
  return checkIn.deniedReasonCode ? [checkIn.deniedReasonCode] : [];
}
