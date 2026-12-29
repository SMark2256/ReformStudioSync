import {
  type BookingRuleSettings,
  type HolidayOverrideInput,
  resolveDayHours,
  studioDateTime,
} from './booking-rules';
import { toStudioDayKey } from './pass-rules';

/**
 * Napijegy (TICKET-7). Egy alkalom, a vásárlás napján zárásig érvényes. A zárást a foglalási
 * modul nyitvatartása adja (`resolveDayHours`: heti nyitvatartás, munkaszüneti nap, recepciós
 * felülírás). A lejáratot eladáskor egyszer számoljuk és a bérleten tároljuk (`validUntil`), így a
 * nyitvatartás későbbi módosítása az eladott jegyet nem változtatja meg.
 */

/** A napijegy sablonja mindig egy alkalmas; a `durationDays` napijegynél nem számít, 1 nap. */
export const DAY_TICKET_TOTAL_PASSES = 1;
export const DAY_TICKET_DURATION_DAYS = 1;

/**
 * A napijegy lejárata a vásárlás pillanatából: a nap zárása. Zárt napon (hétvége, ünnep,
 * rendkívüli zárás) és zárástól `null`: ilyenkor napijegy nem adható el (TICKET-78), mert a vendég
 * már nem tudná felhasználni.
 */
export function dayTicketValidUntil(
  soldAt: Date,
  settings: Pick<BookingRuleSettings, 'openingHours'>,
  overrides: readonly HolidayOverrideInput[] = [],
): Date | null {
  const dayKey = toStudioDayKey(soldAt);
  const { hours } = resolveDayHours(dayKey, settings, overrides);
  if (!hours) return null;
  const closing = studioDateTime(dayKey, hours.closesAt);
  return closing.getTime() > soldAt.getTime() ? closing : null;
}
