# Terv — 2026-11-28 — TICKET-18 Recepció: elutasítás oka, kivételes beengedés, lejárt bérletek

Állapot: Jóváhagyva (Márk, 2026-11-28). Alap: `origin/demo` f924375 (a TICKET-7, -14, -15 rajta van). Implementálva: `TICKET-18` ág, d0e23f1.

## Jira TICKET-18 (elfogadási feltételek)
- Tartozó vendég beolvasásakor a recepciós látja az okot és összeget, a monitor nem
- Kivételes beengedés indoklás nélkül nem küldhető
- Lejárt bérlet sehol nem látszik aktívként
- Világos és sötét téma; gate.sh zöld

Megoldás a ticketben: elutasításkor egyértelmű ok (tartozás összege és napja, lejárt bérlet, csak kezelési bérlet) és gyorsgombok: Befizetés, Új bérlet, Alkalom levonása; „Kivételes beengedés” gomb kötelező indoklással (recepciós is), naplózva, a napi listában jelölve; lejárt bérlet „Lejárt” jelöléssel, nem aktívként a vendégkeresőben, a kezelésválasztóban és a vendégadatlapon; kezelés-levonásnál csak a kiválasztott szolgáltatás bérletei; Újdonságok bejegyzés.

## Kiinduló állapot (a TICKET-15 után)
Kész: a szerver DENIED-et ad okkal (`deniedReasonCode`, `debtReasons`, `overrideAllowed`); `forceOverride` + kötelező `overrideReason` (üresen 400), `CHECKIN_OVERRIDE` audit; mock ugyanígy. A `LastCheckInCard` mutatja a tartozás okát/összegét/napjait, a „Kivételes beengedés” gombot és dialógust (`CheckInOverrideDialog`), és a „Kivételesen beengedve” jelvényt. A levonásnál szolgáltatás szerinti bérletszűrés kész (ellenőrizd).

Hiányzik:
1. Nem tartozás miatti elutasítás oka: lejárt bérletnél, csak kezelési bérletnél vagy bérlet nélkül a kártya csak a `reason` szöveget / „Nincs aktív bérlet”-et mutatja, egyértelmű okcímke nélkül.
2. Gyorsgombok elutasításkor: Befizetés, Új bérlet, Alkalom levonása. A Befizetés hiányzik. A beolvasott vendéggel nyissanak; az ok szerint a megfelelő legyen az elsődleges.
3. A kivételes beengedés jelölése a napi listában (`TodayCheckInsCard`).
4. „Lejárt” jelölés mindenhol: vendégkereső, kezelésválasztó, vendégadatlap — ellenőrizni és pótolni.
5. Hiba (itt javítjuk): a levonás és a befizetés modál a gyorsgombról a lista első vendégét választja ki (`guests[0]`), nem a kiválasztott/beolvasott vendéget.

## Rögzített döntések
- Napi lista jelölés forrása: a lista DTO-ja új, opcionális `overridden?: boolean` mezőt kap, a szerver a meglévő `CHECKIN_OVERRIDE` auditból tölti (checkInId alapján), egy lekérdezéssel (nem N+1). Nincs DB-migráció. Ne a reason-szöveg előtagjából döntsön.
- Kivételes beengedés: recepciós és admin is (marad, ahogy a TICKET-15 óta van).
- Monitor: az új mezők nem jutnak el a monitorra (allowlist), ellenőrizd a monitor.gateway spec-et.
- A modál vendégválasztási hibáját itt javítjuk, külön Újdonságok FIX-sorral.

## Munkalista
- shared: napi lista elem DTO `overridden?: boolean`; ha nincs, okkód a nem tartozás miatti elutasításra (pl. EXPIRED_PASS, TREATMENT_ONLY_PASS, NO_PASS) — előbb nézd meg, mit ad már a `deniedReasonCode` (packages/shared/src/entry-rules.ts, contracts).
- api (apps/api/src/modules/check-ins): napi lista `overridden` töltése auditból; spec-teszt.
- mock (apps/web/src/shared/api/mock-engine.ts): ugyanaz a mező és okkód, tesztekkel (pl. mock-engine.check-in-override.test.ts mintájára).
- web: `pages/reception/ui/desk/LastCheckInCard.tsx` okcímke minden elutasításhoz (szövegek egy helyen, `checkInOverrideTexts.ts` mintájára) + gyorsgombsor (Befizetés, Új bérlet, Alkalom levonása); elsődleges: tartozásnál Befizetés, lejárt/nincs bérletnél Új bérlet. `TodayCheckInsCard.tsx` jelvény `overridden` esetén. `ReceptionPage.tsx` / `ReceptionDeskTab.tsx`: a befizetés és levonás modál az átadott vendéggel nyisson. „Lejárt” ellenőrzése: `GuestQuickSearchCard`, `entities/guest` GuestPicker, kezelésválasztó, `GuestModal` bérletlista, `entities/guest/model/passStatus.ts` alapján. Újdonságok (`apps/web/src/entities/release-note/model/releaseNotes.ts`) `version: '0.3'`, `jiraKey: 'TICKET-18'`: egy IMPROVEMENT és egy FIX bejegyzés; `link` csak NEW_PAGE/NEW_FEATURE esetén.
- Ha az E2E-ben van TICKET-18 `test.fixme`, cseréld `test`-re, ha a javítás lefedi.

## Peremesetek
- Offline: sorba tett beolvasás nem kap `overridden` jelölést, amíg a szerver vissza nem igazolja.
- Több ok egyszerre (tagdíj + lejárt bérlet): mind látszik, elsődleges gomb a tartozásé.
- Sztornózott kivételes beengedés: sztornóként jelenik meg, a jelvény maradhat.
- Szkenner: a gyorsgombok és a dialógus ne vegyék el a `useBarcodeScanner` figyelését.
- Világos és sötét téma, csak tokenosztályok; magyar szöveg; FSD (publikus index.ts importok).

## Kihagyjuk
DB-séma változás; monitor felület; `POST guests/:id/measurements` stúdió-ellenőrzés (külön ticket).

## Megvalósítás (worker, 2026-11-28)
- Okkódok (`ArrivalDeniedReason`): új `PASS_EXPIRED`, `PASS_DEPLETED`, `NO_PASS` a legutóbbi (legkésőbb lejáró, nem sztornózott) bérlet szerint; a `NO_VALID_PASS` az egyéb esetekre maradt. A „csak kezelési bérlet” nem elutasítás (kezelésválasztás), a kártya tájékoztatót mutat, és az Alkalom levonása az elsődleges.
- Több ok egyszerre: a bérlet oka az okcímkében, a tartozás összege a figyelmeztetésben, az elsődleges gomb a Befizetés.
- A modálhiba oka: a beolvasott vendéget a kereső szűrt listájából kereste, és a modál vendéglistájából hiányozhatott. Most a teljes listából keres, a modál pedig mindig választhatóvá teszi az átadott vendéget (`withSelectableGuest`). Beolvasás nélkül (fejléc gyorsgomb) a `guests[0]` alapértelmezés marad (TICKET-25 E2E).
- E2E-ben nem volt TICKET-18 `test.fixme`.
