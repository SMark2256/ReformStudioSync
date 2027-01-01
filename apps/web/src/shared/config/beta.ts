/**
 * Béta build (TICKET-76): a `main` és a `beta` ágból készül (`vite.config.ts`), valódi vendégekhez. A kód
 * minden ágon ugyanaz; itt csak az nem látszik, ami éles munkánál zavarna: a Demó mód és a tesztkártyák.
 */
export const isBetaBuild = (): boolean => import.meta.env.VITE_BETA === 'true';
