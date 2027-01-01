/**
 * Újdonságok (Release Notes) — az „Újdonságok” menüpont egyetlen adatforrása.
 *
 * Szabályok (részletesen: docs/WORKFLOW.md → „Újdonságok bejegyzés”):
 * - Minden bejegyzéshez kötelező a Jira jegy azonosító (`jiraKey`, pl. `KAN-12`),
 *   hogy a változás visszakövethető legyen. `null` csak a Jira előtti (≤ v0.2) tételeknél.
 * - Navigációs link (`link`) KIZÁRÓLAG `NEW_FEATURE` / `NEW_PAGE` típusnál adható meg,
 *   és csak akkor, ha az új funkció a felületen ténylegesen megtekinthető.
 *   `IMPROVEMENT` / `FIX` típusnál csak szöveges leírás van — ezt a típus is kikényszeríti.
 * - Legújabb bejegyzés kerül a tömb elejére.
 */

export type ReceptionMainTab = 'desk' | 'guests' | 'finance' | 'admin';

export type ReleaseNoteLink =
  | { type: 'receptionTab'; tab: ReceptionMainTab; label: string }
  | { type: 'route'; path: string; label: string };

/**
 * Újdonság-reflektor (TICKET-54): a bejegyzés dátumától 45 napig a `path` oldalon egyszer
 * felajánljuk, hogy egy lépésben megmutatjuk az újdonságot. `target`: a célelem `data-tour`
 * horgonya (a `[data-tour]` nélkül), `text`: a buborék szövege.
 */
export interface ReleaseNoteSpotlight {
  path: string;
  target: string;
  text: string;
}

interface ReleaseNoteBase {
  /** Stabil, egyedi azonosító — az olvasottság-jelölés erre épül, utólag ne módosítsd. */
  id: string;
  version: string;
  /** ISO dátum (YYYY-MM-DD) */
  date: string;
  title: string;
  summary: string;
  details?: string[];
  /** Jira jegy kulcs (pl. `KAN-12`). `null` csak a Jira bevezetése előtti tételeknél. */
  jiraKey: string | null;
  spotlight?: ReleaseNoteSpotlight;
}

interface LinkableReleaseNote extends ReleaseNoteBase {
  kind: 'NEW_FEATURE' | 'NEW_PAGE';
  /** Csak ha az új funkció/oldal a felületen ténylegesen megtekinthető. */
  link?: ReleaseNoteLink;
}

interface DescriptionOnlyReleaseNote extends ReleaseNoteBase {
  kind: 'IMPROVEMENT' | 'FIX';
  link?: never;
}

export type ReleaseNote = LinkableReleaseNote | DescriptionOnlyReleaseNote;
export type ReleaseNoteKind = ReleaseNote['kind'];

export const RELEASE_NOTE_KIND_LABELS: Record<ReleaseNoteKind, string> = {
  NEW_PAGE: 'Új oldal',
  NEW_FEATURE: 'Új funkció',
  IMPROVEMENT: 'Fejlesztés',
  FIX: 'Javítás',
};

/** Az Újdonságok szűrője: az „Új oldal” az „Új funkció” csoportba tartozik. */
export type ReleaseNoteFilter = 'all' | 'feature' | 'improvement' | 'fix';

export const RELEASE_NOTE_FILTERS: {
  value: ReleaseNoteFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Mind' },
  { value: 'feature', label: 'Új funkció' },
  { value: 'improvement', label: 'Fejlesztés' },
  { value: 'fix', label: 'Javítás' },
];

const RELEASE_NOTE_KIND_FILTER: Record<
  ReleaseNoteKind,
  Exclude<ReleaseNoteFilter, 'all'>
> = {
  NEW_PAGE: 'feature',
  NEW_FEATURE: 'feature',
  IMPROVEMENT: 'improvement',
  FIX: 'fix',
};

export const matchesReleaseNoteFilter = (
  note: ReleaseNote,
  filter: ReleaseNoteFilter,
): boolean =>
  filter === 'all' || RELEASE_NOTE_KIND_FILTER[note.kind] === filter;

export const isReleaseNoteFilter = (
  value: string,
): value is ReleaseNoteFilter =>
  RELEASE_NOTE_FILTERS.some((f) => f.value === value);

const JIRA_BASE_URL = (
  (import.meta.env.VITE_JIRA_BASE_URL as string | undefined) ||
  'https://reformstudiosync.atlassian.net'
).replace(/\/+$/, '');

export const countUnseenReleaseNotes = (seenIds: string[]): number =>
  RELEASE_NOTES.filter((n) => !seenIds.includes(n.id)).length;

export const getJiraIssueUrl = (jiraKey: string): string =>
  `${JIRA_BASE_URL}/browse/${encodeURIComponent(jiraKey)}`;

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    id: 'v0.5-live-without-demo',
    version: '0.5',
    date: '2027-01-02',
    kind: 'IMPROVEMENT',
    title: 'Az éles címen nincs Demó mód',
    summary:
      'A stúdió éles címén nem látszik a Demó mód és a recepció tesztkártyái, így munka közben csak valódi vendégekkel találkozol. Gyakorolni a demó címén lehet.',
    jiraKey: 'TICKET-76',
  },
  {
    id: 'v0.5-payment-recorded-once',
    version: '0.5',
    date: '2026-12-30',
    kind: 'FIX',
    title: 'Megszakadt befizetés: egyszer kerül a kasszába',
    summary:
      'Ha a Befizetés ablakban megszakad a kapcsolat, nyugodtan próbáld újra: az összeg csak egyszer rögzül, a tagdíj és a bérlet hátraléka is egyszer csökken.',
    details: [
      'Ha az első próbálkozás más adatokkal már rögzült, a rendszer szól, és nem könyvel újra. Ilyenkor nézd meg a vendég befizetéseit.',
      'Két külön befizetés továbbra is két tétel.',
    ],
    jiraKey: 'TICKET-80',
  },
  {
    id: 'v0.5-pass-only-for-its-service',
    version: '0.5',
    date: '2026-12-29',
    kind: 'FIX',
    title: 'A bérlet és a napijegy csak a saját kezelésére használható',
    summary:
      'Minden bérletnél látszik, melyik kezelésre szól. A Reformer-bérletek és a napijegy a Reformer Pilatesre érvényesek, másra nem vonható le belőlük alkalom.',
    details: [
      'Új bérletsablonnál az adminnak meg kell adnia a kezelést; a listában és az eladáskor is látszik.',
      'Napijegy zárt napon és zárás után nem adható el.',
      'Alkalom levonásakor a vendég bérletének kezelése van kijelölve. Ha többféle bérlete van, te választod ki, melyikre jött.',
    ],
    jiraKey: 'TICKET-78',
  },
  {
    id: 'v0.5-sale-recorded-once',
    version: '0.5',
    date: '2026-12-29',
    kind: 'FIX',
    title: 'Megszakadt eladás: egyszer kerül a kasszába',
    summary:
      'Ha bérlet vagy jegy eladásakor megszakad a kapcsolat, nyugodtan próbáld újra: az összeg csak egyszer rögzül.',
    details: [
      'Ha az első próbálkozás más adatokkal már rögzült, a rendszer szól, és nem könyvel újra. Ilyenkor nézd meg a vendég bérleteit és befizetéseit.',
      'Két külön vásárlás továbbra is két tétel.',
    ],
    jiraKey: 'TICKET-80',
  },
  {
    id: 'v0.5-check-in-duplicate-scan',
    version: '0.5',
    date: '2026-12-29',
    kind: 'FIX',
    title: 'Egy belépés, egy üdvözlés',
    summary:
      'Ha ugyanazt a kártyát egyszerre többször olvassátok be, csak egy látogatás rögzül, és a monitor egyszer köszönti a vendéget. Az offline várólista ismételt beküldése sem duplázza meg a belépést.',
    jiraKey: 'TICKET-79',
  },
  {
    id: 'v0.5-guest-quick-actions',
    version: '0.5',
    date: '2026-12-29',
    kind: 'FIX',
    title: 'Vendégválasztás befizetés és alkalomlevonás előtt',
    summary:
      'Beolvasás nélkül előbb válassz vendéget a recepción. Beolvasás után vagy a vendég adatlapjáról indítva a megfelelő vendég már ki van jelölve.',
    details: [
      'A Beléptetés gyorsgomb azonosított vendég nélkül senkit nem léptet be, hanem a kódmezőbe lép.',
    ],
    jiraKey: 'TICKET-71',
  },
  {
    id: 'v0.5-booking-week-fits',
    version: '0.5',
    date: '2026-12-29',
    kind: 'IMPROVEMENT',
    title: 'Foglalások: a heti nézet egyben látszik',
    summary: 'A hét minden napja kifér a képernyőre, nem kell oldalra görgetni.',
    details: [
      'Egy nap csak akkor bomlik sávokra, ha egyidejű foglalások vannak rajta, így a nevek jobban elférnek.',
      'Keskeny kijelzőn a név rövidítve látszik; a foglalásra kattintva minden adat megjelenik.',
    ],
    jiraKey: 'TICKET-57',
  },
  {
    id: 'v0.5-guest-booking-self-service',
    version: '0.5',
    date: '2026-12-29',
    kind: 'NEW_FEATURE',
    title: 'Online foglaló: a vendég a fiókjából módosít és mond le',
    summary:
      'A kóddal belépett vendég a foglalásai mellől, a visszaigazoló levél nélkül is módosíthat vagy lemondhat.',
    details: [
      'A foglalás melletti „Módosítás vagy lemondás” link a beállított határidőig látszik; utána a recepció tud segíteni.',
      'A foglalóból megnyitható az adatkezelési tájékoztató. A szöveg egyelőre tervezet, jogi ellenőrzésre vár.',
    ],
    link: { type: 'route', path: '/foglalas', label: 'Online foglaló megnyitása' },
    jiraKey: 'TICKET-57',
  },
  {
    id: 'v0.5-booking-emails-retry',
    version: '0.5',
    date: '2026-12-29',
    kind: 'IMPROVEMENT',
    title: 'Foglalási levelek: automatikus újraküldés',
    summary:
      'Ha egy visszaigazolás, emlékeztető vagy más foglalási levél elsőre nem megy ki, a rendszer magától újrapróbálja.',
    details: [
      'A foglalási levelek állapota a Levelezés oldal naplójában látszik; a hibás levél onnan kézzel is újraküldhető.',
      'Az elkésett levél (például emlékeztető a kezelés kezdete után) már nem megy ki.',
    ],
    jiraKey: 'TICKET-57',
  },
  {
    id: 'v0.3-booking-settings-admin-only',
    version: '0.4',
    date: '2026-12-13',
    kind: 'IMPROVEMENT',
    title: 'Foglalási beállítások: mit állít a recepció és mit az admin',
    summary:
      'A nyitvatartást, a foglalási szabályokat, a kezeléseket és a munkaszüneti napokat csak az admin módosítja; a gépletiltás és a zárvatartás a recepcióé is.',
    details: [
      'Foglalások → Beállítások: a recepció a Gépek, a Rendkívüli zárvatartás és gépletiltás, valamint a Google Naptár szinkron kártyát látja.',
      'A Nyitvatartás és foglalási szabályok, a Kezelések és sorrend és a Munkaszüneti napok kártya csak adminnak jelenik meg, és a szerver is csak az admin módosítását fogadja el.',
    ],
    jiraKey: 'TICKET-57',
  },
  {
    id: 'v0.3-passes-admin-controls-hidden',
    version: '0.4',
    date: '2026-12-13',
    kind: 'FIX',
    title: 'Bérletek: az admin gombjai csak adminnak látszanak',
    summary:
      'Az új bérletsablon, az új szolgáltatás, a bérlet hosszabbítása és fagyasztása csak adminnak jelenik meg.',
    details: [
      'Ezeket a műveleteket a szerver eddig is csak adminnak engedte; a recepció a gombot látta, de a mentés hibával megállt.',
      'A Bérletek és termékek oldalon a recepció a listákat látja, a vendégadatlap Bérletek fülén a bérleteket és a belépéseket.',
    ],
    jiraKey: 'TICKET-24',
  },
  {
    id: 'v0.3-monitor-pairing-hint',
    version: '0.4',
    date: '2026-12-13',
    kind: 'FIX',
    title: 'Vendégmonitor: jó helyre mutat a párosítás',
    summary:
      'A Vendégmonitor kódbekérő képernyője a Monitorok oldalra küld (a profilpanelből), ott generálható a párosító kód.',
    jiraKey: 'TICKET-38',
  },
  {
    id: 'v0.3-reception-denied-reason',
    version: '0.3',
    date: '2026-11-28',
    kind: 'IMPROVEMENT',
    title: 'Elutasítás oka és gyorsgombok a recepción',
    summary:
      'Elutasított beolvasásnál látszik az ok, és egy gombnyomással jöhet a befizetés, az új bérlet vagy a levonás.',
    details: [
      'Az elutasító kártya minden esetben megmondja az okot: tartozás (összeggel és napokkal), lejárt bérlet, elfogyott alkalmak, nincs bérlet, fagyasztott bérlet vagy szüneteltetett tagság.',
      'Gyorsgombok a beolvasott vendéggel: Befizetés, Új bérlet eladása, Alkalom levonása. Tartozásnál a Befizetés, lejárt vagy hiányzó bérletnél az Új bérlet a kiemelt gomb.',
      'Csak kezelésre szóló bérletnél a kártya jelzi, hogy a belépés a kezelés levonásával rögzül.',
      'A mai érkezések listájában a kivételesen beengedett vendég jelölést kap.',
      'A lejárt vagy elfogyott bérlet a vendégkeresőben és a vendégválasztóban „Lejárt” / „Nincs alkalom” jelöléssel látszik, nem aktívként.',
    ],
    jiraKey: 'TICKET-18',
  },
  {
    id: 'v0.3-reception-modal-guest',
    version: '0.3',
    date: '2026-11-28',
    kind: 'FIX',
    title: 'A gyorsgombok a beolvasott vendéggel nyílnak',
    summary:
      'A Befizetés és az Alkalom levonása ablak a beolvasott vendéggel nyílik, nem a lista első vendégével.',
    details: [
      'Ha a vendégkeresőben szűrés volt, vagy a vendég nem szerepelt a választó listájában, az ablak korábban a lista első vendégét jelölte ki.',
    ],
    jiraKey: 'TICKET-18',
  },
  {
    id: 'v0.3-debt-entry-rule',
    version: '0.3',
    date: '2026-11-26',
    kind: 'FIX',
    title: 'Belépés tartozással',
    summary:
      'Tartozás esetén a belépés a türelmi idő után megáll, kivételesen beengedhető.',
    details: [
      'Ha a havi tagdíj több mint 5 napja lejárt, vagy egy bérlet hátraléka a vásárlás után 5 napnál tovább fennáll, a beolvasás elutasít; az 5. napon még beengedi a vendéget.',
      'Ha egy bérlet hátraléka nem ismert, a rendszer nem engedi át csendben: elutasít, és az adatlapon kell ellenőrizni.',
      'Az elutasító kártyán látszik az ok, az összeg és a napok száma; a „Kivételes beengedés” gombbal, kötelező indoklással a vendég mégis beléptethető. A beengedés naplózódik.',
      'A vendégmonitoron a tartozás oka és összege nem jelenik meg.',
    ],
    jiraKey: 'TICKET-15',
  },
  {
    id: 'v0.3-day-ticket',
    version: '0.3',
    date: '2026-11-26',
    kind: 'NEW_FEATURE',
    title: 'Napijegy',
    summary: 'Napijegy külön típusként, a vásárlás napján zárásig érvényes.',
    details: [
      'Új bérlettípus a sablonoknál: „Napijegy”, mindig 1 alkalommal.',
      'A lejárat az eladás napjának zárása a Foglalások › Beállítások nyitvatartásából; zárt napon a nap végéig érvényes. A nyitvatartás későbbi módosítása az eladott jegyet nem változtatja meg.',
      'A napijegy nem hosszabbítható és nem fagyasztható; a vendég adatlapján a lejárat időponttal látszik.',
      'A meglévő „1 Alkalmas Napijegy” sablonok és az eladott jegyek napijeggyé váltak; a még érvényes régi jegyek lejárata nem rövidült.',
    ],
    jiraKey: 'TICKET-7',
    link: { type: 'route', path: '/passes', label: 'Bérletek megnyitása' },
  },
  {
    id: 'v0.3-pass-debt',
    version: '0.3',
    date: '2026-11-26',
    kind: 'NEW_FEATURE',
    title: 'Bérlet-hátralék (részletfizetés)',
    summary: 'A bérlet hátralékos része látszik a vendég adatlapján.',
    details: [
      'Bérleteladáskor „Részletfizetés” jelöléssel a vendég most csak egy részt fizet; a különbözet a bérlet hátraléka.',
      'A vendég adatlapján a bérlet mellett látszik az ár, a befizetett összeg, a hátralék és az, hogy mióta áll fenn.',
      'A bérlethez rögzített befizetés csökkenti, a teljes rendezés megszünteti a hátralékot; egy részlet sztornója visszaállítja.',
      'Beolvasáskor a recepciós kártya a tagdíj-elmaradás mellett a bérlet-hátralékot is jelzi (csak a recepción látható).',
    ],
    jiraKey: 'TICKET-14',
  },
  {
    id: 'v0.3-beauty-basics',
    version: '0.3',
    date: '2026-11-21',
    kind: 'NEW_FEATURE',
    title: 'Kozmetikai kezelések és helyben beengedés',
    summary: 'Kozmetikai kezelések a foglalási naptárban, és helyben beengedés szabad helyre.',
    details: [
      'A „Kozmetikus 1” saját oszlopot kap a napi naptárban; egyszerre egy vendéggel dolgozik.',
      'Arckezelések (120 perc), arcmasszázs, laminálás, lifting (60 perc) és lézeres szőrtelenítés területenként (30 vagy 60 perc); egyelőre csak a recepción foglalhatók.',
      '„Most kezdődik”: az új foglalás ablakában a vendég azonnal beengedhető szabad helyre, a 30 perces határ nélkül, és rögtön „Megérkezett” lehet.',
      'A kozmetikai bérletből megérkezéskor 1 alkalom vonódik le, ugyanúgy, mint a gépi kezeléseknél.',
      'Nyitvatartás: hétköznap 07:00–19:00, utolsó kezdés 18:00; a kezelésnek a zárásig bele kell férnie. Az utolsó kezdés a Beállítások fülön módosítható.',
    ],
    jiraKey: 'TICKET-59',
    link: { type: 'route', path: '/bookings', label: 'Foglalások megnyitása' },
  },
  {
    id: 'v0.3-online-booking',
    version: '0.3',
    date: '2026-11-17',
    kind: 'NEW_PAGE',
    title: 'Online időpontfoglalás',
    summary:
      'Új Foglalások oldal: valós idejű napi naptár gépenként, heti nézet egy gépre, várólista és foglalási szabályok. A vendégek a /foglalas oldalon belépés nélkül foglalhatnak.',
    details: [
      'A kapacitást a rendszer ellenőrzi (Hypoxi 3 fő, nyirokmasszázs 2 fő, a HIEMT és az Intimpad közös 1 fős gépen), a kezelés utáni 5 perc szünet is foglaltság.',
      'Több kezelés egymás után, a beállított sorrendben foglalható; részleges lemondásnál a többi megmarad.',
      'Foglaláskor nincs levonás: megérkezéskor vagy a „Nem jelent meg” rögzítésekor pontosan 1 alkalom vonódik le, ami visszaállítással visszavonható.',
      'Nyitvatartás, munkaszüneti napok (felülírható), rendkívüli zárvatartás és gépletiltás a Beállítások fülön; a zárvatartás csak jelzi az érintett foglalásokat.',
      'A vendég e-mailben visszaigazolást, 24 órás emlékeztetőt és kezelőlinket kap; online módosítás és lemondás legalább 24 órával előtte.',
      'Felszabaduló helyre a legrégebben várakozó vendég kap ajánlatot, 30 percig neki tartjuk.',
      'Google Naptár egyirányú szinkron, ha be van állítva.',
    ],
    jiraKey: 'TICKET-57',
    link: { type: 'route', path: '/bookings', label: 'Foglalások megnyitása' },
  },
  {
    id: 'v0.3-feature-tablet-guest-intake',
    version: '0.3',
    date: '2026-11-17',
    kind: 'NEW_FEATURE',
    title: 'Tabletes vendégfelvétel',
    summary:
      'Az új vendég (vagy új szolgáltatás) adatlapját a vendég a tableten tölti ki és írja alá; a recepció ellenőrzi és jóváhagyja, a vendégprofil és az aláírt PDF-ek automatikusan elkészülnek.',
    details: [
      'Indítás a Vendégfelvétel oldalon: új vagy meglévő vendég, Köredzés és Hypoxi csomag; hasonló adatú vendégnél figyelmeztetés.',
      'Átadás ezen az eszközön vagy valós időben a párosított vendégfelvételi tabletre (Monitorok oldal: „Vendégfelvételi tablet”).',
      'A tableten csak az adott kitöltés látszik; kilépni a munkatárs kilépési kódjával lehet.',
      'Egészségügyi kérdőív, ellenjavallatok, tagsági szerződés, hozzájárulások; kockázatos válasznál figyelmeztetés a kérdés alatt.',
      'Meglévő vendégnél csak a még hiányzó dokumentumokat kéri.',
      'Profilkép, mérések (Omron, körfogatok), érintőceruzás aláírás; jóváhagyás után a PDF-ek a vendégprofil Dokumentumok fülén, e-mailben újraküldhetők.',
      'A dokumentumszövegek helyőrzők: jogi és szakmai felülvizsgálatra várnak.',
    ],
    jiraKey: 'TICKET-56',
    link: { type: 'route', path: '/intake', label: 'Vendégfelvétel megnyitása' },
  },
  {
    id: 'v0.3-new-feature-mailing',
    version: '0.3',
    date: '2026-11-17',
    kind: 'NEW_FEATURE',
    title: 'Levelezés: sablonok, automatikus és csoportos levelek',
    summary:
      'Új Levelezés menüpont: e-mail-sablonok élő előnézettel, üdvözlő, születésnapi és névnapi levél, csoportos küldés szűréssel és a kiküldött levelek naplója.',
    details: [
      'Sablonok személyre szabható mezőkkel ({{keresztnev}}, {{teljes_nev}} …), képpel és hivatkozással; tesztlevél a saját címedre.',
      'Az automatikus levelek külön kapcsolhatók, mindegyikhez sablon rendelhető; egy vendég egy alkalomra csak egyszer kap levelet.',
      'Csoportos küldés szolgáltatás, bérletállapot és utolsó látogatás szerint, a címzettek listájával; csak a hozzájáruló vendégek kapják, leiratkozó linkkel.',
      'A vendégadatlap Levelek fülén egyéni levél írható, és látszanak a vendég korábbi levelei.',
      'A levelek kimenő sorban, óránkénti korláttal mennek ki; a hibás levél újraküldhető.',
    ],
    jiraKey: 'TICKET-55',
    link: { type: 'route', path: '/mailing', label: 'Levelezés megnyitása' },
  },
  {
    id: 'v0.3-fix-demo-sandbox-new-guests',
    version: '0.3',
    date: '2026-11-14',
    kind: 'FIX',
    title: 'Új vendég a demó szimulátorban',
    summary:
      'A demó beléptető szimulátora és a Tesztvendégek lista újratöltés nélkül mutatja az újonnan felvett vendégeket.',
    details: [
      'A szimulátorban vendégválasztóval bármely vendég beolvasható, az imént felvett is.',
      'A recepción vagy más böngészőfülön felvett vendég is azonnal megjelenik.',
    ],
    jiraKey: 'TICKET-3',
  },
  {
    id: 'v0.3-measurement-delete',
    version: '0.3',
    date: '2026-11-14',
    kind: 'IMPROVEMENT',
    title: 'Hibás mérés törlése',
    summary:
      'A vendégadatlap Mérések fülén a hibásan rögzített mérés megerősítés után törölhető. Adminisztrátor bármelyiket, munkatárs a saját maga által rögzítettet törölheti.',
    jiraKey: 'TICKET-8',
  },
  {
    id: 'v0.3-guest-photo-lightbox',
    version: '0.3',
    date: '2026-11-14',
    kind: 'IMPROVEMENT',
    title: 'Vendégfotók nagyban',
    summary:
      'A vendég adatlapján a Fényképek fülön a képre kattintva a teljes fotó nagyban, levágás nélkül nyílik meg, a kezelés nevével, a megjegyzéssel, a dátummal és a mérettel.',
    details: [
      'Több fotó között az „Előző” és „Következő” gombbal vagy a bal és jobb nyíllal lehet lapozni.',
      'Bezárás: X gomb, Esc vagy kattintás a kép mellé.',
    ],
    jiraKey: 'TICKET-52',
  },
  {
    id: 'v0.3-sell-pass-guest-picker',
    version: '0.3',
    date: '2026-11-14',
    kind: 'FIX',
    title: 'Vendégválasztó a bérleteladásban',
    summary:
      'Az „Új bérlet” ablakban név, vonalkód vagy telefonszám alapján kiválaszthatod a vendéget; a gyorsgomb már nem választ helyetted, eladni csak kiválasztott vendégnek lehet.',
    details: [
      'Vendégprofilból, a vendéglistából vagy a beléptetés után nyitva a vendég előre ki van választva, de módosítható.',
      'Ugyanez a kereshető választó van az alkalomlevonás és a befizetés ablakában is.',
    ],
    jiraKey: 'TICKET-4',
  },
  {
    id: 'v0.3-scanner-typing-fix',
    version: '0.3',
    date: '2026-11-14',
    kind: 'FIX',
    title: 'Gyors gépelés a QR-olvasó mellett',
    summary:
      'Szövegmezőben a gyors gépelés már nem akad be, és nem indít téves beolvasást. A QR-kódot fókuszált mezőből is beolvassuk, a kód nem marad a mezőben.',
    details: [
      'A név, e-mail és megjegyzés mezőkben a QR-olvasó nem avatkozik be, ide bármi beírható.',
    ],
    jiraKey: 'TICKET-5',
  },
  {
    id: 'v0.3-tours-everywhere',
    version: '0.3',
    date: '2026-11-13',
    kind: 'IMPROVEMENT',
    title: 'Bemutató minden oldalon',
    summary:
      'Vendégek, Bérletek, Pénzügy, Újdonságok és Beállítások: itt is megmutatjuk, mi hol van, és az újdonságokat is ott, ahol vannak.',
    jiraKey: 'TICKET-54',
  },
  {
    id: 'v0.3-page-tour',
    version: '0.3',
    date: '2026-11-13',
    kind: 'NEW_FEATURE',
    title: 'Oldalbemutató',
    summary:
      'Új oldalon a sarokban felajánljuk, hogy megmutatjuk, mi hol van. A fejléc „?” gombjával bármikor újranézheted.',
    details: [
      'A bemutató csak akkor indul, ha a „Mutasd” gombra kattintasz; a felajánlás bezárva vagy a bemutató végignézése után nem jön vissza, másik gépen sem.',
      'Lépésenként kiemeljük a pult egy részét: beléptetés, vendégkereső, utolsó belépés, mai belépések, mai kassza és a QR csatorna. A nyilakkal léptethetsz, az Esc kihagyja.',
      'A Beállítások → Súgó alatt a „Bemutatók újraindítása” gombbal minden bemutatót újra felajánlunk.',
    ],
    jiraKey: 'TICKET-53',
    link: { type: 'receptionTab', tab: 'desk', label: 'Recepció megnyitása' },
  },
  {
    id: 'v0.3-qr-channel-off-by-default',
    version: '0.3',
    date: '2026-11-12',
    kind: 'IMPROVEMENT',
    title: 'A QR csatorna alapból kikapcsolva',
    summary:
      'Megnyitáskor a QR csatorna (a vonalkód- és QR-olvasó figyelése) ki van kapcsolva; a fejlécben a „QR csatorna” gombbal kapcsolható be.',
    details: [
      'A kód kézi beírása és a tesztkártyák kikapcsolt csatornával is működnek.',
    ],
    jiraKey: 'TICKET-50',
  },
  {
    id: 'v0.3-test-cards',
    version: '0.3',
    date: '2026-11-12',
    kind: 'IMPROVEMENT',
    title: 'Tesztkártyák a beléptetés kipróbálásához',
    summary:
      'A tesztkörnyezetben a Vonalkódos beléptetés alatt kiemelt tesztkártyák vannak: egy kártyára kattintva a beléptetés úgy működik, mintha a vendég kártyáját olvastad volna be. Élesben nem jelennek meg.',
    details: [
      'Minden kártyán a vendég neve, a kipróbálható eset (például „15+ nap tartozás, lejárt bérlet”) és a kártyaszám látszik.',
    ],
    jiraKey: 'TICKET-49',
  },
  {
    id: 'v0.3-passes-dialogs',
    version: '0.3',
    date: '2026-11-12',
    kind: 'IMPROVEMENT',
    title: 'Bérletek és szolgáltatások felvétele külön ablakban',
    summary:
      'A Bérletek és termékek oldalon az új bérletsablont és szolgáltatást a kártya fejlécében lévő „Új bérletsablon” és „Új szolgáltatás” gombbal, külön ablakban veheted fel, így a listák átláthatóbbak. A Pénzügy táblázatai is olvashatóbbak lettek.',
    details: [
      'Mentés után az ablak bezárul, és az új tétel azonnal megjelenik a listában; ha hiba történik, az ablak nyitva marad, és látszik a hiba oka.',
      'Az árak, időtartamok és alkalomszámok nem törnek több sorba, a „Csak nőknek” jelölés a szolgáltatás neve mellett látszik.',
      'A Pénzügy oldalon a késési kategóriák egy sorban látszanak, és az összegek a táblázatokban egy sorban maradnak.',
    ],
    jiraKey: 'TICKET-48',
  },
  {
    id: 'v0.3-clearer-guests',
    version: '0.3',
    date: '2026-11-12',
    kind: 'IMPROVEMENT',
    title: 'Átláthatóbb vendéglista és adatlap',
    summary:
      'A Vendégek listájában minden sor legfeljebb két sor magas: a bérlet neve alatt látszik a havi tagság, a hosszú megjegyzés egy sorra rövidül. A vendég adatlapján az alapadatok szakaszokra bontva, a belső feljegyzések külön blokkban jelennek meg.',
    details: [
      'A rövidített szövegek teljes változata a szövegre mutatva látszik.',
      'Kisebb képernyőn (laptopon ikonsávval, tableten) a Telefon oszlop helyett szélesebb a Bérlet oszlop; a telefonszám és az e-mail-cím az adatlapon látszik, és a kereső is megtalálja.',
      'A szűrő (Mind, Érvényes, Hamarosan lejár, Lejárt) és a kereső asztali gépen egy sorban, telefonon külön sorban, a kereső teljes szélességben.',
      'Az adatlap Áttekintés fülén: Személyes adatok, Elérhetőség, Kártya és Megjegyzés; a mentés gomb a szakaszok alján. A fülsor telefonon oldalra görgethető.',
    ],
    jiraKey: 'TICKET-47',
  },
  {
    id: 'v0.3-calmer-desk',
    version: '0.3',
    date: '2026-11-12',
    kind: 'IMPROVEMENT',
    title: 'Átláthatóbb recepciós pult',
    summary:
      'A recepciós pult rendezettebb lett: felül egy kiemelt Új vendég gomb, a Beléptetés, az Alkalom levonása, az Új bérlet és a Befizetés mellette kisebb gombokként maradt meg, a vendégkereső soraiban pedig csak a Köredzés gomb látszik.',
    details: [
      'A Vendégkeresőben a Kezelés -1, az Adatlap és a digitális kártya a sor végi „⋯” gombbal nyíló menüben van; a vendég nevére kattintva továbbra is az adatlap nyílik meg.',
      'A Vonalkódos beléptetés kártyán egy rövid sor maradt, a részletes magyarázat a kérdőjel gombra kattintva olvasható.',
      'A tesztkártyák csak tesztkörnyezetben (demó, helyi fejlesztés) látszanak, élesben nem.',
      'Felül az összesítő és az ünnepi sáv, alatta bal oldalon a beléptetés, az utoljára azonosított vendég és a kereső, jobb oldalon a mai kassza és a mai érkezések, egyenletes résekkel.',
    ],
    jiraKey: 'TICKET-46',
  },
  {
    id: 'v0.3-airier-layout',
    version: '0.3',
    date: '2026-11-12',
    kind: 'IMPROVEMENT',
    title: 'Levegősebb felület',
    summary:
      'Nagyobb térközök és olvashatóbb táblázatok minden oldalon. A kapcsolatjelzők (QR csatorna, kijelzők, hang, tablet) az oldalak tetejéről a fejlécbe költöztek.',
    details: [
      'A kártyák, a táblázatsorok és az űrlapmezők között több a hely, a táblázatok szövege nagyobb lett.',
      'A fejléc jobb oldalán egy pötty mutatja a QR csatorna és a kapcsolat állapotát; kattintásra ugyanúgy szüneteltethető a csatorna, szimulálható az offline mód, némítható a hang, és innen nyílik a Tablet Aláíró.',
      'Telefonon és tableten a pöttyökre koppintva egy kis menüben látszanak a feliratok és a kapcsolók.',
    ],
    jiraKey: 'TICKET-45',
  },
  {
    id: 'v0.3-version-changelog-from-news',
    version: '0.3',
    date: '2026-11-11',
    kind: 'IMPROVEMENT',
    title: 'Verziónkénti változáslista',
    summary:
      'A verziószám és a verziónkénti változáslista egy helyről frissül. A bejelentkezésnél és a Vendégmonitoron mindig a futó verzió látszik, és a verziószámra kattintva verziónként láthatod, mi változott.',
    details: [
      'A változáslista az Újdonságok bejegyzéseiből épül: elöl a jelenlegi verzió nyitva, alatta a korábbi verziók egy kattintással lenyithatók.',
      'Az Újdonságok közé a legelső (v0.1) verzió tételei is bekerültek.',
    ],
    jiraKey: 'TICKET-44',
  },
  {
    id: 'v0.3-fix-monitor-service-greeting',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'Szolgáltatáshoz illő üdvözlés',
    summary: 'A vendégmonitor a szolgáltatáshoz illően köszönti a vendéget.',
    details: [
      'Köredzésnél „Jó edzést kívánunk!” (csak nőknek szóló köredzésnél „Női Köredzés” címkével), alakformáló kezelésnél „Kellemes kezelést kívánunk!”, kozmetikánál „Kellemes kikapcsolódást kívánunk!”.',
      'Ugyanez a szöveg jelenik meg a recepciós visszajelzésben, az „Utoljára azonosított vendég” kártyán és a kezelésválasztó monitor-előnézetében; dupla beolvasásnál a korábbi belépés szövege marad.',
    ],
    jiraKey: 'TICKET-43',
  },
  {
    id: 'v0.3-feature-guest-gender-women-only',
    version: '0.3',
    date: '2026-11-11',
    kind: 'NEW_FEATURE',
    title: 'Vendég neme, női köredzés',
    summary: 'Vendég neme; a női köredzés csak női vendégnek adható.',
    details: [
      'Új vendég felvételekor a nem kötelező; a rendszer a keresztnévből előtölti, de átírható. A meglévő vendégeknél a keresztnév alapján töltöttük ki, amit nem ismert fel, ott „Nincs megadva” áll: ezt az adatlapon pótold.',
      'A csak nőknek szóló szolgáltatás (női köredzés) bérlete és havi tagsága férfi vendégnek nem adható el, és vele nem léptethető be; az eladásnál és a kezelésválasztóban ezek nem választhatók.',
      '„Nincs megadva” nemnél az eladás és a belépés engedélyezett, de figyelmeztetést kapsz, hogy pótold. Új szolgáltatásnál a „Csak nőknek” jelölővel állíthatod be a korlátozást.',
    ],
    link: { type: 'receptionTab', tab: 'guests', label: 'Vendégkartoték megnyitása' },
    jiraKey: 'TICKET-42',
  },
  {
    id: 'v0.3-guest-sheet-arrivals',
    version: '0.3',
    date: '2026-11-11',
    kind: 'IMPROVEMENT',
    title: 'Belépések a vendégadatlapon',
    summary: 'A vendégadatlapon látszanak a belépések.',
    details: [
      'Az új „Belépések” fül minden belépést mutat, legújabb elöl: időpont, köredzés vagy kezelés (szolgáltatással), bérlet, rögzítő munkatárs és állapot (sikeres, sztornózott, elutasított, az okkal együtt).',
      'A tagsággal vagy időalapú bérlettel történt, levonás nélküli köredzés is megjelenik.',
      'A Bérletek fülön bérletenként lenyitható, melyik belépés kötődött az adott bérlethez.',
    ],
    jiraKey: 'TICKET-40',
  },
  {
    id: 'v0.3-fix-pass-freeze-calendar-days',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'Pontosabb bérletfagyasztás',
    summary:
      'Fagyasztás feloldásakor naptári napok szerint hosszabbodik a lejárat, és csak érvényes bérlet fagyasztható.',
    details: [
      'A lejárat annyi nappal tolódik, ahány naptári nap telt el a fagyasztás és a feloldás napja között (legalább 1 nappal).',
      'Lejárt, elfogyott vagy sztornózott bérletnél nem jelenik meg a „Fagyasztás” gomb; a fagyasztott bérlet „Feloldás” gombja mindig elérhető.',
      'A bérlet-előzményekben látszik, melyik munkatárs fagyasztotta vagy oldotta fel a bérletet.',
    ],
    jiraKey: 'TICKET-41',
  },
  {
    id: 'v0.3-fix-scan-treatment-selection',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'Alkalmas bérletnél kezelésválasztó nyílik',
    summary:
      'Alkalmas bérletnél a beolvasás után a kezelésválasztó ablak nyílik meg; nincs ingyenes köredzés.',
    jiraKey: 'TICKET-39',
  },
  {
    id: 'v0.3-whats-new-filter',
    version: '0.3',
    date: '2026-11-11',
    kind: 'IMPROVEMENT',
    title: 'Szűrhető Újdonságok',
    summary:
      'Az Újdonságok listája típus szerint szűrhető, a részletek pedig kártyánként nyithatók.',
    details: [
      'A lista fölötti kapcsolóval csak az új funkciók, a fejlesztések vagy a javítások jeleníthetők meg; a „Mind” visszahozza a teljes listát.',
      'A részletes leírás alapból rejtve van, a kártya alján a „Részletek” gombbal nyitható ki.',
    ],
    jiraKey: 'TICKET-37',
  },
  {
    id: 'v0.3-page-monitors',
    version: '0.3',
    date: '2026-11-11',
    kind: 'NEW_PAGE',
    title: 'Monitorok: külön oldal a vendégmonitoroknak',
    summary:
      'A vendégmonitorok és tabletek kezelése saját oldalt kapott, amelyet a nevedre kattintva felnyíló panelből érsz el.',
    details: [
      'A panelben a Beállítások fölött van a Monitorok menüpont; jobb szélén látod, hány monitor kapcsolódik éppen.',
      'Itt párosíthatsz új tabletet 6 jegyű kóddal, küldhetsz teszt jelet, és nyithatod meg a Vendégmonitort új ablakban. A Bérletek és termékek oldalról ez a rész kikerült.',
    ],
    jiraKey: 'TICKET-38',
    link: { type: 'route', path: '/monitors', label: 'Monitorok megnyitása' },
  },
  {
    id: 'v0.3-feat-monitor-birthday-confetti',
    version: '0.3',
    date: '2026-11-11',
    kind: 'NEW_FEATURE',
    title: 'Születésnapi köszöntés a Vendégmonitoron',
    summary:
      'Születésnapos vendégeinket konfetti köszönti a Vendégmonitoron.',
    details: [
      'Ha a vendég a születésnapján sikeresen belép (köredzésre vagy kezelésre), a Vendégmonitoron 2 másodpercig konfetti hullik, és a neve alatt megjelenik a „Boldog születésnapot!” felirat.',
      'Elutasításnál és ismételt beolvasásnál nincs konfetti és felirat. A születési dátum nem jelenik meg a monitoron.',
    ],
    jiraKey: 'TICKET-36',
  },
  {
    id: 'v0.3-login-email-code',
    version: '0.3',
    date: '2026-11-11',
    kind: 'IMPROVEMENT',
    title: 'Belépés e-mailben kapott kóddal',
    summary:
      'Jelszó helyett e-mailben kapott belépőkóddal lehet belépni. Add meg az e-mail címed, és a levélben érkező 6 jegyű kódot írd be; a kód 10 percig érvényes, és csak egyszer használható.',
    jiraKey: 'TICKET-35',
  },
  {
    id: 'v0.3-fix-monitor-live-status',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'A Vendégmonitor valós kapcsolatállapotot mutat',
    summary:
      'A Vendégmonitor fejléce csak akkor írja, hogy „Élő Socket + Helyi Szinkron Aktív”, ha a szerver ténylegesen fogadta a kijelzőt; kapcsolódás közben „Kapcsolódás a szerverhez…”, kapcsolat nélkül „Csak helyi szinkron” látszik. Ha a párosítást a recepción bontod, vagy a szerver már nem ismeri a kijelzőt, a monitor azonnal újra a 6 jegyű párosító kódot kéri.',
    jiraKey: 'TICKET-32',
  },
  {
    id: 'v0.3-fix-monitor-revoked-disconnect',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'A törölt kijelző azonnal lekapcsolódik',
    summary:
      'Ha egy Vendégmonitort törölsz, vagy új párosító kódot kérsz hozzá, a kijelző kapcsolata azonnal megszűnik: a recepción már nem látszik online-nak, és nem számít bele az „Online (N kijelző)” számba.',
    jiraKey: 'TICKET-31',
  },
  {
    id: 'v0.3-fix-monitor-display-count',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'Helyes kijelzőszám a recepción',
    summary:
      'Az eszközsor „Online (N kijelző)” felirata már csak a ténylegesen kapcsolódó Vendégmonitorokat számolja: a recepciós fülek nem számítanak bele, és a szám nem nő magától. Ha egy kijelző sem kapcsolódik, 0 látszik.',
    jiraKey: 'TICKET-30',
  },
  {
    id: 'v0.3-fix-monitor-stable-connection',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'A Vendégmonitor megbízhatóan megjeleníti a beléptetett vendéget',
    summary:
      'A Vendégmonitor és a recepció tartósan kapcsolódva marad a szerverhez, nem csatlakozik újra folyamatosan. A beléptetett vendég üdvözlése így nem vész el útközben, és a kapcsolat nem terheli feleslegesen a kijelzőt.',
    jiraKey: 'TICKET-29',
  },
  {
    id: 'v0.3-sidebar-settings',
    version: '0.3',
    date: '2026-11-11',
    kind: 'NEW_FEATURE',
    title: 'Új oldalsáv és Beállítások: téma és felületszín',
    summary:
      'A bal oldali menü sötét, lebegő kártya lett. A nevedre kattintva felcsúszó panelből éred el a Beállításokat, a téma kapcsolót és a kijelentkezést. A Beállításokban a téma mellett a felület színét is kiválaszthatod.',
    details: [
      'Ikonsávra csukva az egeret a menü fölé húzva kinyílik a tartalom fölött, és elhagyva visszacsukódik. A választás (nyitva vagy ikonsáv) keskeny és széles képernyőn külön mentődik.',
      'Hat felületszín közül választhatsz (Kékeszöld, Kék, Indigó, Bordó, Borostyán, Olajzöld); a gombok, az aktív menüpont és a jelölők ehhez igazodnak, világos és sötét témában is.',
      'A téma és a felületszín ezen a gépen mentődik, és újratöltés után villanás nélkül megmarad. A Vendégmonitor megjelenése nem változik.',
      'A menü alján látszik a futó verzió; rákattintva az Újdonságok nyílnak meg.',
    ],
    jiraKey: 'TICKET-28',
    link: { type: 'route', path: '/settings', label: 'Beállítások megnyitása' },
  },
  {
    id: 'v0.3-fix-deduct-treatment-feedback',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'A kezeléslevonás jelzi, ha valami hiányzik',
    summary:
      'Az „1 Alkalom Levonása & Üdvözlés” gomb már nem marad csendben: ha nincs kiválasztott vendég, kezelés vagy bérlet, a mező alatt megjelenik, mi hiányzik. Ha még egyetlen kezelés sincs felvéve, az ablak ezt külön jelzi, és megmondja, hol lehet kezelést felvenni.',
    jiraKey: 'TICKET-27',
  },
  {
    id: 'v0.3-fix-payment-round-amount',
    version: '0.3',
    date: '2026-11-11',
    kind: 'FIX',
    title: 'Befizetés kerek összeggel is rögzíthető',
    summary:
      'A Befizetés rögzítése ablakban bármilyen pozitív, egész forintösszeg megadható, így a havi tagdíj és a kerek összegek (pl. 3 000 Ft) is rögzíthetők. Érvénytelen összegnél (pl. 0 Ft vagy üres mező) a mező alatt hibaüzenet jelenik meg.',
    jiraKey: 'TICKET-25',
  },
  {
    id: 'v0.3-ui-finance-passes-news',
    version: '0.3',
    date: '2026-11-11',
    kind: 'IMPROVEMENT',
    title: 'Megújult Pénzügy, Bérletek és termékek, Újdonságok, bejelentkezés és demó',
    summary:
      'Ezek az oldalak is az új, nyugodtabb felületet kapták: egységes kártyák, táblázatok, gombok és ablakok, világos és sötét témában is jól olvashatóan. A működésük nem változott.',
    details: [
      'Pénzügy: felül a napi kassza négy összesítője, alatta a lejárt tagdíjak és a mai tranzakciók táblázata. A fizetés sztornója előtt megerősítést kér a rendszer.',
      'Bérletek és termékek: a bérletsablonok és a szolgáltatások táblázatban, alattuk az új tétel űrlapja. A vendégmonitorok párosítása ugyanitt van; a párosítás bontása és a kijelző törlése megerősítést kér.',
      'A bérleteladás, a befizetés rögzítése és a kezeléslevonás ablaka egységes fejlécet, görgethető törzset, alul Mégse és megerősítő gombot kapott; telefonon teljes képernyős.',
      'A bejelentkezés, a demó oldal és a v0.2 kiadási jegyzék az új stílust követi. A Vendégmonitor megtartja a fix sötét megjelenését, színátmenetek nélkül.',
    ],
    jiraKey: 'TICKET-24',
  },
  {
    id: 'v0.3-guests-new-ui',
    version: '0.3',
    date: '2026-11-11',
    kind: 'IMPROVEMENT',
    title: 'Megújult Vendégek oldal és vendégadatlap',
    summary:
      'A Vendégek oldal áttekinthető táblázatot kapott: kártyaszám, név, telefon, bérlet, fennmaradó alkalmak, lejárat és állapot egy sorban. Egy sorra kattintva megnyílik a vendég adatlapja.',
    details: [
      'Szűrő a lista fölött: Mind, Érvényes, Hamarosan lejár, Lejárt / elfogyott; mellette a találatok száma.',
      'A kártya, a kezelés levonása és a bérlet eladása a sor végi menüből érhető el.',
      'A vendégadatlap az új felületi stílust követi, világos és sötét témában is; a levonás visszavonása megerősítést kér.',
      'Telefonon a táblázat helyett soronként egy kártya látszik.',
    ],
    jiraKey: 'TICKET-23',
  },
  {
    id: 'v0.3-reception-desk-new-ui',
    version: '0.3',
    date: '2026-11-11',
    kind: 'IMPROVEMENT',
    title: 'Megújult Recepció oldal',
    summary:
      'A Recepció nyugodtabb, egységes kinézetet kapott: felül a gyorsműveletek és a napi összesítő, alatta két oszlopban a beolvasás, az utoljára azonosított vendég, a vendégkereső, a mai kassza és a mai érkezések.',
    details: [
      'Az Új vendég, a Beléptetés, az Alkalom levonása, az Új bérlet és a Befizetés gomb az oldal címe mellett van.',
      'A napi összesítő négy számot mutat: mai forgalom, mai bevétel, lejárt tagdíjak és lejáró bérletek. A mai ünnepeltek alatta, külön sorban látszanak.',
      'A beléptetés állapotát (Sikeres, Dupla leolvasás, Elutasítva, Visszavonva) jelvény mutatja, a működés nem változott.',
      'Világos és sötét témában, telefonon és tableten is jól olvasható.',
    ],
    jiraKey: 'TICKET-22',
  },
  {
    id: 'v0.3-app-shell-sidebar',
    version: '0.3',
    date: '2026-11-11',
    kind: 'IMPROVEMENT',
    title: 'Új oldalsó menü és fejléc',
    summary:
      'A felső fülsor helyett bal oldali menüből éred el a Recepciót, a Vendégeket, a Bérleteket és termékeket és a Pénzügyet. Minden résznek saját címe van, így könyvjelzőzhető, és frissítés után is ugyanott maradsz.',
    details: [
      'A menü összecsukható ikonsávvá (Ctrl+B), tableten alapból így látszik; telefonon a fejléc menü gombjával nyílik.',
      'A Vendégmonitor a menüből külön ablakban nyílik, ahogy eddig a felső gombbal.',
      'Az Újdonságok és a Demó mód a menü alján van; az Újdonságok mellett látszik az olvasatlan bejegyzések száma.',
      'A kijelentkezés a menü alján, a nevedre kattintva érhető el. A téma gomb és a dátum a fejlécben maradt.',
      'A szkenner, az offline mód és a hang kapcsolója, valamint a Tablet Aláíró a recepció tetején található.',
    ],
    jiraKey: 'TICKET-21',
  },
  {
    id: 'v0.3-pass-occasion-consistency',
    version: '0.3',
    date: '2026-11-09',
    kind: 'FIX',
    title: 'Pontos alkalomszám sztornó és visszavonás után',
    summary:
      'A bérlet hátralévő alkalmai mindig a ténylegesen levont, vissza nem vont kezelésekből számolódnak, így sztornó vagy visszavonás után sem csúsznak el.',
    details: [
      'Ugyanaz a kezelés csak egyszer írható jóvá: a beléptetés sztornója és a levonás visszavonása egymást is lezárja, a napi érkezésekből is kikerül.',
      'Kezelés csak olyan bérletről vonható le, amely arra a szolgáltatásra szól és már elkezdődött.',
      'Egy későbbi részletfizetés sztornója nem tiltja le a bérletet, csak az eladási befizetésé.',
      'A vendég „Kezelések” fülén csak a levonások látszanak; a vásárlás, hosszabbítás és fagyasztás a „Bérletek” fül „Bérlet-előzmények” részébe került, visszavonó gomb nélkül.',
      'A bérlet állapota (aktív, lejárt, elfogyott, fagyasztott, még nem kezdődött, sztornózva) a lejárat napjának végéig pontos.',
      'Minden sztornó és visszavonás naplózva van: ki, mikor, miért.',
    ],
    jiraKey: 'TICKET-16',
  },
  {
    id: 'v0.3-monthly-dues-generation',
    version: '0.3',
    date: '2026-11-08',
    kind: 'FIX',
    title: 'Havi tagdíjak automatikus esedékessége',
    summary:
      'A havi tagdíjak minden hónapban automatikusan esedékessé válnak, így a tartozások és a késési kategóriák (1–5, 6–15, 15+ nap) pontosak.',
    details: [
      'A hónap tagdíja a hónap elejétől látszik a vendég adatlapján, és előre is befizethető.',
      'Ha a tagság a havi esedékességi nap után indul, az első tagdíj a következő hónapban esedékes, így új tag nem indul tartozással.',
      'Szüneteltetett vagy megszűnt tagságra nem keletkezik új tagdíj; újraaktiváláskor a következő esedékes hónaptól folytatódik.',
    ],
    jiraKey: 'TICKET-13',
  },
  {
    id: 'v0.3-monitor-privacy-filter',
    version: '0.3',
    date: '2026-11-08',
    kind: 'FIX',
    title: 'Adatvédett vendégmonitor',
    summary:
      'A vendégmonitor soha nem mutat tartozást vagy elutasítási okot.',
    details: [
      'Elutasításnál a monitoron csak a „Kérjük, fáradj a recepcióhoz!” üzenet jelenik meg, név nélkül.',
      'A tartozás, a vonalkód és az elutasítás oka már a szerverről sem jut el a kijelzőkhöz.',
      'Ha a szerver nem érhető el, a rendszer hibaüzenetet ad, és nem dolgozik kitalált adatokkal (a /demo oldal továbbra is működik).',
    ],
    jiraKey: 'TICKET-17',
  },
  {
    id: 'v0.3-unified-error-messages',
    version: '0.3',
    date: '2026-11-08',
    kind: 'IMPROVEMENT',
    title: 'Egységes hibaüzenetek',
    summary:
      'A rendszer minden hibát egyformán jelez, és ha lejárt a bejelentkezés, automatikusan a belépő oldalra visz.',
    details: [
      'A hibaüzenetek szövege nem változott, de mostantól minden oldalon ugyanúgy jelennek meg.',
      'Lejárt bejelentkezésnél nem kell kézzel kilépni: a rendszer kiléptet, és a belépő oldalra irányít.',
      'Offline módban a beléptetés továbbra is a helyi pufferbe kerül.',
    ],
    jiraKey: 'TICKET-9',
  },
  {
    id: 'v0.2-global-scanner-channel',
    version: '0.2',
    date: '2026-10-22',
    kind: 'NEW_FEATURE',
    title: 'Globális 2D QR-kód és vonalkód szkenner csatorna',
    summary:
      'A fizikai QR/vonalkód olvasó minden megnyitott oldalon működik, fókusztól függetlenül.',
    details: [
      'Input Stealth Guard: a gépi beolvasás nem íródik bele a keresőmezőkbe.',
      'Magyar (HU QWERTZ) billentyűzet-korrekció és URL/JSON/előtag felismerés.',
      'A fejlécben 1 kattintással szüneteltethető a csatorna.',
    ],
    jiraKey: null,
    link: { type: 'receptionTab', tab: 'desk', label: 'Megnyitás a Recepciós Pulton' },
  },
  {
    id: 'v0.2-monitor-pairing',
    version: '0.2',
    date: '2026-10-22',
    kind: 'NEW_FEATURE',
    title: 'Dual-Mode Vendégmonitor és 6 jegyű tablet párosítás',
    summary:
      'A monitor működhet a recepciós PC másodlagos kijelzőjén, vagy önálló tableten 10 percig érvényes párosító kóddal.',
    details: [
      'Eszközmenedzsment: átnevezés, új kód, leválasztás, Teszt Jel küldése.',
    ],
    jiraKey: null,
    link: { type: 'receptionTab', tab: 'admin', label: 'Monitorok & párosítás megnyitása' },
  },
  {
    id: 'v0.2-visit-types',
    version: '0.2',
    date: '2026-10-22',
    kind: 'NEW_FEATURE',
    title: 'Köredzés vs. alkalmas kezelés, adatvédett monitor',
    summary:
      'Köredzésnél nincs alkalomlevonás, alkalmas kezelésnél dedikált ablakban választható a kezelés és a bérlet.',
    details: [
      'A Vendégmonitoron soha nem jelenik meg tartozás vagy pénzügyi adat.',
      'Az üdvözlés megjelenítési ideje 3–30 mp között állítható.',
    ],
    jiraKey: null,
    link: { type: 'receptionTab', tab: 'desk', label: 'Megnyitás a Recepciós Pulton' },
  },
  {
    id: 'v0.2-memberships-finance',
    version: '0.2',
    date: '2026-10-22',
    kind: 'NEW_FEATURE',
    title: 'Havi tagságok és pénzügyi allokáció',
    summary:
      'Havi tagságok kezelése, hátralék-kategóriák (1–5, 6–15, 15+ nap), részbefizetés és célzott befizetés.',
    jiraKey: null,
    link: { type: 'receptionTab', tab: 'finance', label: 'Pénzügy & Tartozások megnyitása' },
  },
  {
    id: 'v0.2-guest-file',
    version: '0.2',
    date: '2026-10-22',
    kind: 'NEW_FEATURE',
    title: 'Bővített vendégkartoték',
    summary:
      'Testmérések naplózása, automatikus WebP képoptimalizálás, belső megjegyzések és e-mail napló.',
    jiraKey: null,
    link: { type: 'receptionTab', tab: 'guests', label: 'Vendégkartoték megnyitása' },
  },
  {
    id: 'v0.2-tablet-signing',
    version: '0.2',
    date: '2026-10-22',
    kind: 'NEW_PAGE',
    title: 'Tablet aláíró felület (/tablet)',
    summary: 'Dedikált aláíró oldal GDPR és állapotfelmérő ívekhez.',
    jiraKey: null,
    link: { type: 'route', path: '/tablet', label: 'Tablet felület megnyitása' },
  },
  {
    id: 'v0.2-daily-dashboard',
    version: '0.2',
    date: '2026-10-22',
    kind: 'NEW_FEATURE',
    title: 'Napi műszerfal',
    summary:
      'Születés- és névnapos vendégek, lejáró bérletek és szolgáltatás-megoszlás egy helyen.',
    jiraKey: null,
    link: { type: 'receptionTab', tab: 'desk', label: 'Megnyitás a Recepciós Pulton' },
  },
  {
    id: 'v0.2-duplicate-scan-cooldown',
    version: '0.2',
    date: '2026-10-22',
    kind: 'IMPROVEMENT',
    title: 'Gyorsabb dupla-leolvasás védelem',
    summary:
      'A véletlen dupla csippantás védelmi ablaka 60 mp-ről 10 másodpercre csökkent, 1 kattintásos felülbírálással.',
    jiraKey: null,
  },
  {
    id: 'v0.2-dark-mode-contrast',
    version: '0.2',
    date: '2026-10-22',
    kind: 'IMPROVEMENT',
    title: 'Sötét mód kontrasztjavítások',
    summary: 'Kártyák, státusz-jelvények és gombok jobb olvashatósága sötét témában.',
    jiraKey: null,
  },
  {
    id: 'v0.1-reception-check-in',
    version: '0.1',
    date: '2026-10-20',
    kind: 'NEW_PAGE',
    title: 'Recepció (/reception)',
    summary:
      'Beléptetés vonalkóddal, automatikus bérletválasztással és dupla lehúzás elleni védelemmel.',
    details: [
      'A rendszer előbb az időalapú bérletet, utána a leghamarabb lejáró alkalmas bérletet választja.',
      'Minden művelet visszaigazoló értesítést ad; a beléptetés és a fizetés egy kattintással sztornózható, a bérlet megújítható.',
      'Kapcsolat nélkül a beolvasások helyi pufferbe kerülnek, és a kapcsolat visszatérésekor automatikusan szinkronizálódnak.',
    ],
    jiraKey: null,
  },
  {
    id: 'v0.1-guest-file',
    version: '0.1',
    date: '2026-10-20',
    kind: 'NEW_PAGE',
    title: 'Vendégkartoték (/guests)',
    summary:
      'Vendégfelvétel, bérlettörténet és felhasználási napló egy helyen.',
    details: [
      'Digitális belépőkártya vonalkóddal és QR-kóddal, PNG letöltéssel és nyomtatással.',
      'A bérlet hosszabbítható (+N nap), fagyasztható és feloldható.',
    ],
    jiraKey: null,
  },
  {
    id: 'v0.1-guest-monitor',
    version: '0.1',
    date: '2026-10-20',
    kind: 'NEW_PAGE',
    title: 'Valós idejű Vendégmonitor (/monitor)',
    summary:
      'A recepciós gép második kijelzőjén vagy párosított tableten köszönti a belépő vendéget; a képernyő nem alszik el.',
    jiraKey: null,
  },
  {
    id: 'v0.1-demo-sandbox',
    version: '0.1',
    date: '2026-10-20',
    kind: 'NEW_PAGE',
    title: 'Demó mód (/demo)',
    summary:
      'Az élő adatbázistól független próbakörnyezet virtuális vonalkódolvasóval és beágyazott monitor-előnézettel.',
    jiraKey: null,
  },
  {
    id: 'v0.1-login-dark-theme',
    version: '0.1',
    date: '2026-10-20',
    kind: 'NEW_FEATURE',
    title: 'Bejelentkezés és sötét téma',
    summary: 'Munkatársi bejelentkezés, és a felület sötét témában is használható.',
    jiraKey: null,
  },
];
