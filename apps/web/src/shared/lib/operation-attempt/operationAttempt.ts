import { toAppError } from '@reform/shared';

/**
 * Az eladási vagy befizetési szándék azonosítója (TICKET-80). Ha a válasz elvész, nem tudjuk,
 * megtörtént-e a könyvelés: az újrapróbálás ezért ugyanazt a kulcsot küldi, és a szerver nem könyvel másodszor.
 * Új kulcs csak lezárt kísérlet (siker vagy egyértelmű elutasítás) után jár, vagy ha az ablakot
 * újranyitva más tartalmú művelet indul.
 */
export function createOperationAttempt(newKey: () => string = () => crypto.randomUUID()) {
  let pending: { key: string; content: string; reopened: boolean } | null = null;

  return {
    keyFor(request: object): string {
      const content = JSON.stringify(request);
      if (!pending || (pending.reopened && pending.content !== content)) {
        pending = { key: newKey(), content, reopened: false };
      }
      return pending.key;
    },
    /** Az ablak bezárult; bizonytalan kimenetelnél az azonos tartalmú művelet kulcsa megmarad. */
    closed(): void {
      if (pending) pending.reopened = true;
    },
    succeeded(): void {
      pending = null;
    },
    /** A szerver egyértelmű elutasítása (4xx) lezárja a kísérletet; hálózati és 5xx hiba nem. */
    failed(error: unknown): void {
      const { status } = toAppError(error);
      if (status >= 400 && status < 500) pending = null;
    },
  };
}
