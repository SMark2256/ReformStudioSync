import type { ArrivalDeniedReason } from '@reform/shared';

/** A kivételes beengedés (TICKET-15) felületi szövegei. */
export const CHECK_IN_OVERRIDE_TEXTS = {
  action: 'Kivételes beengedés',
  title: 'Kivételes beengedés',
  description:
    'A tartozás miatti elutasítás feloldása. Az indoklás kötelező, a beengedés naplózódik.',
  reasonLabel: 'Indoklás',
  reasonPlaceholder: 'Pl. a vendég ma átutalta a tagdíjat, a bizonylatot bemutatta',
  reasonRequired: 'Az indoklás megadása kötelező.',
  cancel: 'Mégse',
  submit: 'Beengedés',
  submitting: 'Beengedés…',
  overriddenBadge: 'Kivételesen beengedve',
  deniedReasonTitle: 'Elutasítás oka',
} as const;

/** Az elutasítás okának rövid címkéje a recepciós kártyán (TICKET-15, TICKET-18). */
export const DENIED_REASON_LABELS: Record<ArrivalDeniedReason, string> = {
  DUES_OVERDUE: 'Tagdíj-elmaradás',
  PASS_DEBT: 'Bérlet-hátralék',
  PASS_DEBT_UNKNOWN: 'Ismeretlen hátralék',
  PASS_EXPIRED: 'Lejárt bérlet',
  PASS_DEPLETED: 'Elfogytak az alkalmak',
  NO_PASS: 'Nincs bérlet',
  NO_VALID_PASS: 'Nincs érvényes bérlet',
  PASS_FROZEN: 'Fagyasztott bérlet',
  MEMBERSHIP_PAUSED: 'Szüneteltetett tagság',
  WOMEN_ONLY: 'Csak nőknek szóló bérlet',
};

/** Az utoljára azonosított vendég gyorsgombjai és a kezelésválasztás tájékoztatója (TICKET-18). */
export const LAST_CHECK_IN_TEXTS = {
  guestSheet: 'Adatlap',
  deduct: 'Alkalom levonása',
  payment: 'Befizetés',
  sell: 'Új bérlet eladása',
  treatmentOnlyTitle: 'Csak kezelésre szóló bérlet',
  treatmentOnlyHint: 'A belépés a kezelés levonásával rögzül.',
  noActivePass: 'Nincs aktív bérlet',
} as const;
