import { Gender, MembershipStatus, PassStatus, PassType, ServiceCategory } from './enums';
import { APP_ERROR_CATALOG, type AppErrorCode } from './errors/catalog';
import { womenOnlyAccess } from './gender';
import { STUDIO_TIME_ZONE } from './membership-dues';


const studioDayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: STUDIO_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Naptári nap a stúdió időzónájában, `YYYY-MM-DD` alakban (szövegként összehasonlítható). */
export function toStudioDayKey(date: Date | string): string {
  return studioDayFormatter.format(new Date(date));
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Fagyasztás feloldásakor jóváírt napok: naptári napok a fagyasztás és a feloldás napja között
 * a stúdió időzónájában (11.07 12:46 → 11.11 18:39 = 4 nap), legalább 1.
 */
export function frozenDaysBetween(frozenAt: Date | string, unfrozenAt: Date | string): number {
  const from = Date.parse(`${toStudioDayKey(frozenAt)}T00:00:00Z`);
  const to = Date.parse(`${toStudioDayKey(unfrozenAt)}T00:00:00Z`);
  return Math.max(1, Math.round((to - from) / DAY_MS));
}

/** Fagyasztható-e a bérlet: csak az érvényes (aktív vagy még nem kezdődött) bérlet. A feloldás mindig mehet. */
export function isPassFreezable(status: PassStatus): boolean {
  return status === PassStatus.ACTIVE || status === PassStatus.NOT_STARTED;
}

/** A felhasználási napló egy sora, amennyi az alkalomszámításhoz kell. */
export interface PassLedgerEntry {
  delta: number;
  reversedAt?: Date | string | null;
}

/** Érvényes (nem visszavont) levonások száma. A pozitív/nulla sorok (vásárlás, hosszabbítás, fagyasztás) nem számítanak. */
export function countActiveDeductions(logs: readonly PassLedgerEntry[]): number {
  return logs.filter((l) => l.delta < 0 && !l.reversedAt).length;
}

/**
 * Hátralévő alkalom = összes − nem visszavont levonások. Egyetlen forrás a szerveren, a mockban és a felületen.
 * Időalapú bérletnél (nincs alkalomszám) `null`.
 */
export function computeRemainingPasses(
  totalPasses: number | null | undefined,
  logs: readonly PassLedgerEntry[],
): number | null {
  if (totalPasses === null || totalPasses === undefined) return null;
  return Math.max(0, totalPasses - countActiveDeductions(logs));
}

export interface PassStatusInput {
  type: PassType | string;
  /** Hátralévő alkalom, lehetőleg a `computeRemainingPasses` eredménye. */
  remainingPasses: number | null | undefined;
  startDate: Date | string;
  expirationDate: Date | string;
  isFrozen: boolean;
  cancelledAt?: Date | string | null;
  /** Percre pontos lejárat (napijegy, TICKET-7); ha meg van adva, ezen túl a bérlet lejárt. */
  validUntil?: Date | string | null;
}

/** Alkalomszámos bérlettípus (alkalmas bérlet és napijegy): elfogyhat, levonás alkalmanként. */
export function isOccasionPassType(type: PassType | string): boolean {
  return type === PassType.OCCASION_BASED || type === PassType.DAY_TICKET;
}

/**
 * Számolt bérletállapot. Sorrend: sztornózott → fagyasztott → még nem kezdődött → lejárt → elfogyott → aktív.
 * A kezdés és a lejárat napra pontos (Europe/Budapest): a lejárat napján 23:59-kor még érvényes.
 * Ha van `validUntil` (napijegy), az percre pontos: a zárás után a jegy lejárt.
 */
export function getPassStatus(pass: PassStatusInput, now: Date = new Date()): PassStatus {
  if (pass.cancelledAt) return PassStatus.CANCELLED;
  if (pass.isFrozen) return PassStatus.FROZEN;
  const today = toStudioDayKey(now);
  if (today < toStudioDayKey(pass.startDate)) return PassStatus.NOT_STARTED;
  if (today > toStudioDayKey(pass.expirationDate)) return PassStatus.EXPIRED;
  if (pass.validUntil && now.getTime() > new Date(pass.validUntil).getTime()) {
    return PassStatus.EXPIRED;
  }
  if (isOccasionPassType(pass.type) && (pass.remainingPasses ?? 0) <= 0) {
    return PassStatus.DEPLETED;
  }
  return PassStatus.ACTIVE;
}

/**
 * Nyitott-e a bérlet (a tárolt `isActive` jelző értéke): nincs sztornózva, és időalapú vagy van még alkalma.
 * A lejáratot és a fagyasztást a `getPassStatus` kezeli.
 */
export function isPassOpen(
  pass: { type: PassType | string; cancelledAt?: Date | string | null },
  remainingPasses: number | null | undefined,
): boolean {
  return !pass.cancelledAt && (pass.type === PassType.TIME_BASED || (remainingPasses ?? 0) > 0);
}

/** A szolgáltatáshoz kötött bérlet csak arra a kezelésre szól; a nem kötött bármelyikre. */
export function passCoversService(
  passServiceId: string | null | undefined,
  serviceId: string,
): boolean {
  return !passServiceId || passServiceId === serviceId;
}

/** A beolvasáskori döntéshez (`resolveArrivalEntitlement`) szükséges bérletadatok. */
export interface ArrivalPassInput extends PassStatusInput {
  serviceId?: string | null;
  /** A bérlet szolgáltatásának kategóriája (szolgáltatáshoz kötött bérletnél). */
  serviceCategory?: ServiceCategory | string | null;
  /** A bérlet szolgáltatása csak nőknek szól (TICKET-42). */
  womenOnly?: boolean | null;
}

/** A beolvasáskori döntéshez szükséges tagságadatok. */
export interface ArrivalMembershipInput {
  status: MembershipStatus | string;
  /** A tagság szolgáltatása (a köredzés) csak nőknek szól (TICKET-42). */
  womenOnly?: boolean | null;
}

/**
 * Köredzésre jogosít-e a bérlet: csak időalapú bérlet, amely nincs szolgáltatáshoz kötve, vagy
 * a szolgáltatása köredzés (CIRCUIT). Alkalmas bérlet és napijegy köredzésre sem ad ingyenes
 * belépést: azokból a kezelésválasztó von le egy alkalmat.
 */
export function passGrantsCircuitEntry(pass: {
  type: PassType | string;
  serviceId?: string | null;
  serviceCategory?: ServiceCategory | string | null;
}): boolean {
  return (
    pass.type === PassType.TIME_BASED &&
    (!pass.serviceId || pass.serviceCategory === ServiceCategory.CIRCUIT)
  );
}

/**
 * Tartozás miatti elutasítás (TICKET-15, `resolveCheckInAccess`): a türelmi idő után lejárt
 * tagdíj, bérlet-hátralék, vagy ismeretlen hátralék (fail-closed). Kivételes beengedéssel feloldható.
 */
export type DebtDeniedReason = 'DUES_OVERDUE' | 'PASS_DEBT' | 'PASS_DEBT_UNKNOWN';

export type ArrivalDeniedReason =
  | 'WOMEN_ONLY'
  | 'PASS_FROZEN'
  | 'MEMBERSHIP_PAUSED'
  /** A legkésőbb lejáró bérlet lejárt (TICKET-18). */
  | 'PASS_EXPIRED'
  /** A legkésőbb lejáró bérlet alkalmai elfogytak (TICKET-18). */
  | 'PASS_DEPLETED'
  /** Nincs se bérlet, se tagság (TICKET-18). */
  | 'NO_PASS'
  /** Egyéb: pl. még nem kezdődött vagy sztornózott bérlet, megszűnt tagság. */
  | 'NO_VALID_PASS'
  | DebtDeniedReason;

/** Az elutasított beolvasás oka a recepciónak (a monitorra nem kerül). */
export const ARRIVAL_DENIED_MESSAGES: Record<ArrivalDeniedReason, string> = {
  WOMEN_ONLY: APP_ERROR_CATALOG['CHECKIN.WOMEN_ONLY'].message,
  PASS_FROZEN: 'A vendég bérlete jelenleg fagyasztva van (szünetel).',
  MEMBERSHIP_PAUSED: 'A vendég havi tagsága jelenleg szüneteltetve van.',
  PASS_EXPIRED: 'A vendég bérlete lejárt, nincs érvényes bérlete vagy aktív tagsága.',
  PASS_DEPLETED: 'A vendég bérletének alkalmai elfogytak, nincs érvényes bérlete.',
  NO_PASS: 'A vendégnek nincs bérlete vagy tagsága.',
  NO_VALID_PASS:
    'Nincs érvényes bérlet vagy aktív tagság (lejárt vagy elfogytak az alkalmak)!',
  DUES_OVERDUE: 'Havi tagdíj-elmaradás a türelmi időn túl.',
  PASS_DEBT: 'Bérlet-hátralék a türelmi időn túl.',
  PASS_DEBT_UNKNOWN: 'Egy bérlet hátraléka nem ismert.',
};

export type ArrivalEntitlement<P, M> =
  /** Aktív havi tagság: köredzés, 0 levonás. */
  | { kind: 'CIRCUIT_MEMBERSHIP'; membership: M }
  /** Köredzésre érvényes időalapú bérlet: köredzés, 0 levonás. */
  | { kind: 'CIRCUIT_PASS'; pass: P }
  /** Csak kezelésre szóló bérlet: a beolvasás nem léptet be, a kezelésválasztó nyílik meg. */
  | { kind: 'TREATMENT_SELECTION'; passes: P[] }
  /** `overridable`: tartozás miatti elutasítás, kivételes beengedéssel feloldható (TICKET-15). */
  | { kind: 'DENIED'; reason: ArrivalDeniedReason; overridable?: boolean };

/**
 * Vonalkódos beolvasás döntése (TICKET-39), egyetlen forrás az API-n és a mockban:
 * 0. férfi vendégnél a csak nőknek szóló tagság és bérlet nem számít (`womenOnlyAccess`, TICKET-42);
 *    ha emiatt nem marad semmi, az elutasítás oka `WOMEN_ONLY`;
 * 1. aktív havi tagság → köredzés belépés;
 * 2. különben a leghamarabb lejáró, köredzésre érvényes időalapú bérlet → köredzés belépés;
 * 3. különben ha van érvényes (aktív) bérlet → kezelésválasztás, a leghamarabb lejáró elöl;
 * 4. különben elutasítás: fagyasztott bérlet, szüneteltetett tagság, a legkésőbb lejáró bérlet
 *    lejárt vagy elfogyott, nincs semmi, vagy egyéb ok (TICKET-18).
 * A beolvasás soha nem von le alkalmat; az a kezelésválasztó megerősítésekor történik.
 */
export function resolveArrivalEntitlement<
  P extends ArrivalPassInput,
  M extends ArrivalMembershipInput,
>(
  input: {
    memberships: readonly M[];
    passes: readonly P[];
    guestGender?: Gender | string | null;
  },
  now: Date = new Date(),
): ArrivalEntitlement<P, M> {
  const blocked = (item: { womenOnly?: boolean | null }) =>
    womenOnlyAccess(input.guestGender, item.womenOnly) === 'DENIED';
  const memberships = input.memberships.filter((m) => !blocked(m));
  const passes = input.passes.filter((p) => !blocked(p));

  const membership = memberships.find(
    (m) => m.status === MembershipStatus.ACTIVE,
  );
  if (membership) return { kind: 'CIRCUIT_MEMBERSHIP', membership };

  const usable = passes
    .filter((p) => getPassStatus(p, now) === PassStatus.ACTIVE)
    .sort(
      (a, b) =>
        new Date(a.expirationDate).getTime() - new Date(b.expirationDate).getTime(),
    );

  const circuitPass = usable.find(passGrantsCircuitEntry);
  if (circuitPass) return { kind: 'CIRCUIT_PASS', pass: circuitPass };

  if (usable.length > 0) return { kind: 'TREATMENT_SELECTION', passes: usable };

  const blockedButValid =
    input.memberships.some(
      (m) => blocked(m) && m.status === MembershipStatus.ACTIVE,
    ) ||
    input.passes.some(
      (p) => blocked(p) && getPassStatus(p, now) === PassStatus.ACTIVE,
    );
  if (blockedButValid) return { kind: 'DENIED', reason: 'WOMEN_ONLY' };

  const today = toStudioDayKey(now);
  const hasFrozenPass = passes.some(
    (p) =>
      p.isFrozen &&
      isPassOpen(p, p.remainingPasses) &&
      today <= toStudioDayKey(p.expirationDate),
  );
  if (hasFrozenPass) return { kind: 'DENIED', reason: 'PASS_FROZEN' };
  if (memberships.some((m) => m.status === MembershipStatus.PAUSED)) {
    return { kind: 'DENIED', reason: 'MEMBERSHIP_PAUSED' };
  }
  if (input.passes.length === 0 && input.memberships.length === 0) {
    return { kind: 'DENIED', reason: 'NO_PASS' };
  }
  // A recepciónak a legutóbbi (legkésőbb lejáró), nem sztornózott bérlet sorsa a beszédes ok.
  const latest = input.passes.filter((p) => !p.cancelledAt).sort(
    (a, b) =>
      new Date(b.expirationDate).getTime() - new Date(a.expirationDate).getTime(),
  )[0];
  const latestStatus = latest && getPassStatus(latest, now);
  if (latestStatus === PassStatus.EXPIRED) return { kind: 'DENIED', reason: 'PASS_EXPIRED' };
  if (latestStatus === PassStatus.DEPLETED) return { kind: 'DENIED', reason: 'PASS_DEPLETED' };
  return { kind: 'DENIED', reason: 'NO_VALID_PASS' };
}

/** Miért nem vonható le alkalom az adott állapotú bérletről (`null`, ha levonható). */
export function passDeductionError(status: PassStatus): AppErrorCode | null {
  switch (status) {
    case PassStatus.ACTIVE:
      return null;
    case PassStatus.FROZEN:
      return 'PASS.FROZEN';
    case PassStatus.NOT_STARTED:
      return 'PASS.NOT_STARTED';
    case PassStatus.DEPLETED:
      return 'PASS.NO_REMAINING';
    default:
      return 'PASS.EXPIRED';
  }
}
