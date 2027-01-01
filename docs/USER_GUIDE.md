# ReformStudioSync — Felhasználói kézikönyv (Recepció és admin)

> **Érvényes:** v0.4 (a `demo`-n), 2026-12-13. A v0.3 óta a `main`-en futó változat ugyanezt a felületet használja.
> A kézikönyvben **félkövérrel** szedett szövegek pontosan így látszanak a felületen (gombok, menüpontok, fülek).

Ez a kézikönyv a recepciós munkatársaknak és a stúdióvezetőnek szól. Feladatonként írja le, mit hol találsz, és mit kell lépésről lépésre megtenned.

## Tartalom

1. [Belépés és a felület](#1-belépés-és-a-felület)
2. [Napi nyitás](#2-napi-nyitás)
3. [Vendégmonitor és Monitorok](#3-vendégmonitor-és-monitorok)
4. [Recepció: beléptetés](#4-recepció-beléptetés)
5. [Vendégek](#5-vendégek)
6. [Bérletek, befizetések, pénzügy](#6-bérletek-befizetések-pénzügy)
7. [Foglalások (online időpontfoglalás)](#7-foglalások-online-időpontfoglalás)
8. [Tabletes vendégfelvétel](#8-tabletes-vendégfelvétel)
9. [Levelezés](#9-levelezés)
10. [Újdonságok, verzió, Demó mód](#10-újdonságok-verzió-demó-mód)
11. [Gyakori kérdések](#11-gyakori-kérdések)

---

## 1. Belépés és a felület

### Hogyan lépek be?

Jelszó nincs: a rendszer minden belépéskor egy egyszer használatos kódot küld e-mailben.

1. Nyisd meg a rendszert a böngészőben (a `/login` oldal nyílik meg).
2. Írd be az **E-mail cím** mezőbe a munkahelyi e-mail címed, és kattints a **Kód küldése** gombra.
3. Nézd meg a leveleid között a 6 jegyű kódot. A kód **10 percig érvényes**, és csak egyszer használható.
4. Írd be a **Belépőkód** mezőbe, és kattints a **Belépés** gombra. A Recepció oldal nyílik meg.

- Nem jött meg a kód, vagy lejárt? Kattints az **Új kód kérése** gombra.
- Elírtad az e-mail címet? Kattints a **Másik e-mail cím** gombra.
- Ha a munkamenet lejár, a rendszer automatikusan visszavisz a belépőoldalra.

### Hol találom a menüt? (oldalsáv)

A menü a bal oldali sötét oldalsávban van. Két csoportja van:

| Csoport | Menüpont | Mire való |
| --- | --- | --- |
| **Napi működés** | **Recepció** | beléptetés, gyorsműveletek, napi összesítő |
| | **Foglalások** | napi és heti foglalási naptár, várólista, foglalási beállítások |
| | **Vendégmonitor** | új ablakban nyitja a vendég felé néző kijelzőt |
| **Ügyfelek** | **Vendégek** | vendéglista és vendégadatlapok |
| | **Vendégfelvétel** | tabletes adatlap-kitöltés és aláírás |
| | **Bérletek és termékek** | bérletsablonok, szolgáltatások és kezelések |
| | **Pénzügy** | napi kassza, lejárt tagdíjak, mai tranzakciók |
| | **Levelezés** | sablonok, automatikus és csoportos levelek, napló |

Az oldalsáv alján van az **Újdonságok** (piros szám jelzi az olvasatlanokat) és a **Demó mód**.

- Az oldalsáv az **Oldalsáv összecsukása** gombbal (vagy a **Ctrl+B** billentyűkkel) összecsukható; ilyenkor csak az ikonok látszanak.
- Telefonon és keskeny kijelzőn a menü a fejléc bal szélén lévő menü gombbal nyílik.
- Minden oldalnak saját címe van: könyvjelzőzhető, és frissítés után ugyanott maradsz.

### Mi van a profilpanelben?

Az oldalsáv alján a **nevedre** kattintva egy panel csúszik fel:

- **Monitorok**: a vendégmonitorok és tabletek kezelése (jobbra az aktív kijelzők száma). Lásd [3. pont](#3-vendégmonitor-és-monitorok).
- **Beállítások**: megjelenés és súgó.
- **Téma**: világos ↔ sötét kapcsoló.
- **Kijelentkezés**.

A neved alatt a futó verzió látszik (pl. **Verzió 0.4**); rákattintva az Újdonságok nyílik meg.

### Mi van a fejlécben?

Balra az aktuális oldal neve, jobbra a dátum és az idő, a **?** gomb (az oldal bemutatója, ahol van) és a téma gomb (Hold / Nap ikon). A Recepció oldalon itt látszanak a kapcsolatjelzők is (lásd [4.1](#41-mit-látok-a-recepció-oldalon)).

### Hogyan állítom be a témát és a felületszínt?

1. Profilpanel → **Beállítások**.
2. **Téma**: **Világos** vagy **Sötét**.
3. **Felületszín**: az elsődleges gombok, az aktív menüpont és a jelölők színe. Választható: Kékeszöld, Kék, Indigó, Bordó, Borostyán, Olajzöld.
4. A **Gombstílusok** sor csak előnézet: megmutatja, hogyan néz ki a három gombtípus a választott színnel.

A beállítás **ezen a gépen** mentődik, és azonnal érvényes. A Vendégmonitor kinézete nem változik (fix sötét dizájn).

### Mi az oldalbemutató?

Egy új oldalon a sarokban felajánljuk, hogy megmutatjuk, mi hol van. Később a fejléc **?** gombjával bármikor újranézheted. A **Beállítások → Súgó → Oldalbemutatók** sorban minden bemutatót újra felajánltathatsz.

---

## 2. Napi nyitás

1. Lépj be (lásd [1. pont](#1-belépés-és-a-felület)).
2. Indítsd el a Vendégmonitort:
   - **Ugyanazon a gépen (második kijelző):** oldalsáv → **Vendégmonitor**. Húzd az új ablakot a vendég felé néző kijelzőre, és kattints a **Teljes Képernyő** gombra.
   - **Különálló tablet vagy TV:** ha egyszer már párosítottad, csak nyisd meg rajta a `/monitor` oldalt. Új eszköz párosítása: [3.2](#32-hogyan-párosítok-különálló-kijelzőt-vagy-tabletet).
3. Nézd meg a Recepció fejlécében, hogy az **Online (N kijelző)** jelző zöld, és N a bekapcsolt monitorok száma.
4. Ha vonalkódolvasót használsz, kapcsold be a fejlécben a **QR csatorna** gombot (zöld pötty). Alapból ki van kapcsolva.
5. Ha vendégfelvételi tabletet használsz, nyisd meg rajta a `/tablet/intake` oldalt; a tablet a „A tablet készen áll…” üzenettel várja a kitöltést.

---

## 3. Vendégmonitor és Monitorok

A vendégmonitorok és a vendégfelvételi tabletek kezelése: profilpanel → **Monitorok**. Az oldal kártyája: **Vendégmonitorok és tabletek**.

### 3.1. Hogyan indítom a Vendégmonitort a recepciós gépen?

Ha a gépen be vagy jelentkezve, a monitornak nem kell kód.

1. Oldalsáv → **Vendégmonitor**, vagy a Monitorok oldalon **Vendégmonitor megnyitása új ablakban**.
2. Húzd az ablakot a vendég felé néző kijelzőre.
3. Kattints a **Teljes Képernyő** gombra. A képernyő nem alszik el.

### 3.2. Hogyan párosítok különálló kijelzőt vagy tabletet?

Olyan eszközön, ahol nem vagy bejelentkezve (pl. a pult tabletje, egy TV), 6 jegyű kóddal kell párosítani.

1. Monitorok oldal → **Különálló kijelző párosítása 6 jegyű kóddal**.
2. Válaszd ki az eszköz típusát: **Vendégmonitor** vagy **Vendégfelvételi tablet**.
3. Adj nevet az **Eszköz neve** mezőben (két eszköz neve nem egyezhet).
4. Kattints a **Párosító kód generálása** gombra. A kód **10 percig** érvényes, a visszaszámlálás látszik.
5. Az eszközön nyisd meg:
   - Vendégmonitornál a `/monitor` oldalt, írd be a kódot, és kattints a **Kijelző párosítása és indítása** gombra;
   - Vendégfelvételi tabletnél a `/tablet/intake` oldalt, írd be a **Párosító kód** mezőbe, és kattints a **Párosítás** gombra.
6. A listában az eszköz **Párosítva, aktív** jelölést kap.

### 3.3. Hogyan kezelem a párosított eszközöket?

Az eszköz sorában:

- **Teszt jel**: a kijelzőn „Teszt jel sikeresen fogadva” jelenik meg. Az összes kijelzőnek: **Teszt jel küldése a kijelzőkre**.
- Átnevezés: a ceruza ikonnal.
- **Párosítás bontása, új kód**: a régi párosítás azonnal megszűnik, új kód készül. A kijelző azonnal a kódbekérő képernyőre vált.
- **Új kód kérése**: lejárt kódnál.
- **Törlés** (folyamatban lévő párosításnál **Párosítás megszakítása**): a bejegyzés törlődik, a kapcsolat megszakad.

**Üdvözlés ideje:** az **Üdvözlő üzenet megjelenítési ideje (mp)** mezőben 3–30 másodperc állítható.

### 3.4. Mit lát a vendég a monitoron?

A Vendégmonitor **adatvédett**: soha nem mutat tartozást, összeget, vonalkódot vagy elutasítási okot.

| Helyzet | Amit a vendég lát |
| --- | --- |
| Sikeres köredzés-érkezés | „Üdvözlünk, [név]!” és a szolgáltatáshoz illő jókívánság: köredzésnél „Jó edzést kívánunk!” (a csak nőknek szóló köredzésnél a fejlécben „Női Köredzés”) |
| Kezelés levonása | a kezelés neve, a hátralévő alkalmak száma, „Kellemes kezelést kívánunk!”; kozmetikánál „Kellemes kikapcsolódást kívánunk!” |
| Utolsó alkalmak | „Már csak N alkalom maradt a bérleteden!” vagy „Ez volt az utolsó alkalmad a bérleten!” |
| Születésnap | „Boldog születésnapot!” konfettivel |
| Dupla leolvasás | „Érkezés Már Rögzítve” |
| Elutasítás | „Recepciós Egyeztetés”, „Kérjük, fáradj a recepcióhoz!” |
| Sztornó | „Rögzítés Visszavonva”, „Kérjük, egyeztess a recepcióval.” |

Ha a párosítást a recepción bontották vagy törölték, a monitor azonnal a 6 jegyű kódot kéri.

---

## 4. Recepció: beléptetés

### 4.1. Mit látok a Recepció oldalon?

- **Felül, a cím mellett:** a gyorsműveletek (**Beléptetés**, **Alkalom levonása**, **Új bérlet**, **Befizetés**) és a kiemelt **Új vendég** gomb.
- **Napi összesítő:** **Mai forgalom**, **Mai bevétel** (alatta a havi), **Lejárt tagdíjak** (késési kategóriák, **Tartozások** link), **Lejáró bérletek**. Alatta: ki ünnepel ma (születés- vagy névnap).
- **Bal oszlop:** **Vonalkódos beléptetés**, **Utoljára azonosított vendég**, **Vendégkereső**.
- **Jobb oszlop:** **Mai kassza** (Készpénz, Bankkártya, Átutalás) és **Mai érkezések és kezelések**.
- **A fejlécben (kapcsolatjelzők):**
  - **QR csatorna**: a vonalkódolvasó figyelése minden oldalon (zöld = aktív). Alapból ki van kapcsolva.
  - **Online (N kijelző)** / **Offline puffer (N)**: kapcsolat és a csatlakozott monitorok száma.
  - Hangszóró ikon: hangjelzés be/ki.
  - **Tablet**: a tabletes aláíró nézet (`/tablet`).
  - Keskeny kijelzőn ezek egy **Kapcsolatok** legördülőben vannak.

### 4.2. Hogyan léptetek be vendéget?

**Vonalkódolvasóval:**

1. Kapcsold be a fejlécben a **QR csatorna** gombot.
2. Csippantsd le a vendég kártyáját vagy a telefonján lévő digitális kártyát. Nem kell előtte semmibe kattintanod; a rendszer minden oldalon figyel, és szövegmezőbe nem ír bele véletlenül.

**Kézzel:** írd be a kódot a **Vonalkódos beléptetés** mezőbe („Csippantsd le a QR-kódot, vagy írd be (pl. 100001)”), és nyomj Entert. Ez akkor is működik, ha a QR csatorna ki van kapcsolva.

Az eredmény felugró üzenetben és az **Utoljára azonosított vendég** kártyán látszik, a Vendégmonitor pedig üdvözli a vendéget.

### 4.3. Mit jelent a beolvasás eredménye?

| Jelvény / üzenet | Hang | Mit jelent | Mit tegyél |
| --- | --- | --- | --- |
| **Sikeres** (zöld) | magas | A belépés rögzült. Köredzésnél havi tagsággal vagy időalapú bérlettel nincs levonás („0 levonás”). | Semmit. Tévedésnél **Sztornó**. |
| **Rögzítve (Figyelem!)** (sárga) | dupla | Sikeres, de figyelj: utolsó vagy utolsó előtti alkalom, a bérlet 3 napon belül lejár, tagdíj-elmaradás 5 napon belül, vagy hiányzik a vendég neme. | Ajánld fel a megújítást: **Bérlet megújítás**. |
| **Kezelésválasztás** (sárga) | dupla | A vendégnek csak alkalmas (kezelés-) bérlete van. Még nem rögzült belépés. | Lásd [4.4](#44-mi-történik-ha-a-vendégnek-alkalmas-bérlete-van-kezelésválasztó). |
| **Dupla leolvasás** (sárga) | dupla | 10 másodpercen belül másodszor olvastad be. Nem történt levonás. | Lásd [4.6](#46-mit-tegyek-dupla-leolvasásnál). |
| **Elutasítva** (piros) | mély | Nincs érvényes bérlet. Az ok a kártyán látszik. | Lásd [4.5](#45-mit-tegyek-ha-a-belépést-elutasítja). |

Elutasítási okok: **Tagdíj-elmaradás**, **Bérlet-hátralék**, **Ismeretlen hátralék**, **Lejárt bérlet**, **Elfogytak az alkalmak**, **Nincs bérlet**, **Nincs érvényes bérlet**, **Fagyasztott bérlet**, **Szüneteltetett tagság**, **Csak nőknek szóló bérlet**.

### 4.4. Mi történik, ha a vendégnek alkalmas bérlete van? (kezelésválasztó)

Ha a vendégnek csak alkalmas bérlete van (pl. Hypoxi), a csippantás **nem rögzít belépést**, hanem megnyílik az **Alkalmas Kezelés Kiválasztása & Bérlet Levonás** ablak, előre kitöltve.

1. Ellenőrizd a **Kezelés** és a bérlet választását (a kezelés neve a vendégmonitoron is megjelenik).
2. Ha kell, írj **Megjegyzés a kezeléshez (nem kötelező)** szöveget.
3. Kattints az **1 Alkalom Levonása & Üdvözlés** gombra. A belépés és a levonás ekkor rögzül, a monitor üdvözli a vendéget.

Ha a **Mégse** gombra kattintasz, nem rögzül semmi. Kezelésbérlettel nem lehet ingyenes köredzés-belépést rögzíteni.

### 4.5. Mit tegyek, ha a belépést elutasítja?

Az **Utoljára azonosított vendég** kártyán látszik az **Elutasítás oka**, tartozásnál az összeg és a napok száma is (ez csak a recepción látszik). Alatta a megfelelő gyorsgomb a beolvasott vendéggel nyílik:

- **Befizetés**: tartozásnál (lásd [6.2](#62-hogyan-rögzítek-befizetést)).
- **Új bérlet eladása**: lejárt vagy elfogyott bérletnél (a felugró üzenetben: **Bérlet eladása most**).
- **Alkalom levonása**: ha kezelésre jött.
- **Adatlap**: a vendég adatlapja.

**Tartozás szabálya:** ha a havi tagdíj-elmaradás vagy a bérlet-hátralék **5 napnál régebbi**, a beolvasás elutasít (az 5. napon még beenged, figyelmeztetéssel).

**Kivételes beengedés** (csak tartozás miatti elutasításnál):

1. Kattints a **Kivételes beengedés** gombra.
2. Írd be az **Indoklás** mezőbe, miért engeded be (pl. „a vendég ma átutalta a tagdíjat, a bizonylatot bemutatta”). Kötelező.
3. Kattints a **Beengedés** gombra.

A beengedés naplózódik, és a vendég a mai érkezések között **Kivételesen beengedve** jelölést kap.

### 4.6. Mit tegyek dupla leolvasásnál?

Ha 10 másodpercen belül kétszer olvasod be ugyanazt a kártyát, a rendszer nem von le újra. Ha szándékos (pl. a vendég egy barátját is a saját bérletére lépteti be), kattints a **Mégis rögzítés** gombra (a felugró üzenetben vagy a kártyán).

### 4.7. Hogyan léptetek be vendéget kártya nélkül?

1. A **Vendégkereső** mezőbe írd be a vendég nevét, telefonszámát vagy vonalkódját.
2. A találat sorában:
   - **Köredzés**: köredzés-érkezés (tagsággal vagy köredzés-bérlettel 0 levonás; alkalmas bérletnél a kezelésválasztó nyílik meg);
   - a **⋯** menüben: **Kezelés -1**, **Adatlap**, **Digitális kártya (QR)**.

A lejárt vagy elfogyott bérletű vendég a találatok között jelölve látszik, a fagyasztott **Fagyasztva** jelölést kap.

A fejléc **Beléptetés** gyorsgombja az utoljára azonosított vendéget lépteti be köredzésre.

### 4.8. Hogyan vonok vissza egy téves beléptetést? (sztornó)

- A felugró üzenetben: **Sztornó (Visszavonás)**, vagy
- az **Utoljára azonosított vendég** kártyán: **Sztornó**, vagy
- a **Mai érkezések és kezelések** listában a sor **Sztornó** gombjával.

A levont alkalom visszakerül a bérletre, a tétel **Visszavonva** jelölést kap, és a Vendégmonitor is jelzi.

### 4.9. Mi történik, ha elmegy az internet?

A fejlécben **Offline puffer (N)** jelenik meg sárga pöttyel. A beolvasásokat nyugodtan folytathatod: a rendszer elmenti őket, és a kapcsolat visszatérésekor automatikusan szinkronizál. A Recepción sárga sáv mutatja, hány beléptetés várakozik; a **Szinkronizálás most** gombbal kézzel is elindíthatod. Ha egy offline beolvasás kezelésválasztást igényel, a szinkronizálás után figyelmeztetés jelzi.

---

## 5. Vendégek

### 5.1. Hogyan keresek a vendégek között?

Oldalsáv → **Vendégek**. A **Vendéglista** táblázat oszlopai: **Kártya**, **Név**, **Telefon**, **Bérlet**, **Fennmaradó**, **Lejárat**, **Állapot**, **Műveletek**.

- Szűrés bérletállapot szerint: **Mind**, **Érvényes**, **Hamarosan lejár**, **Lejárt / elfogyott**.
- Keresés: **Név, kártyaszám, telefon vagy e-mail**.
- A sorra kattintva megnyílik a vendég adatlapja.
- A sor **⋯** menüje: **Adatlap**, **Digitális kártya**, **Kezelés levonása**, **Bérlet eladása**.

### 5.2. Hogyan veszek fel új vendéget?

1. Kattints az **Új vendég** gombra (Recepció vagy Vendégek oldal).
2. **Személyes adatok:** **Vezetéknév \***, **Keresztnév \***, **Nem \*** (a keresztnév alapján előtöltve, ellenőrizd!), **Születési dátum**, **Névnap (HH-NN, pl. 07-26)**.
3. **Elérhetőség:** **Telefonszám**, **E-mail-cím**, és ha a vendég kéri: **Hozzájárul a hírlevelekhez és köszöntőkhöz (születés- és névnap)**.
4. **Kártya:** fizikai kártyánál kattints a **Vonalkód / kártyaszám** mezőbe, és csippantsd le az új kártyát. Üresen hagyva a rendszer generál kódot.
5. **Megjegyzés:** rövid összefoglaló vagy egészségügyi megjegyzés.
6. Kattints a **Vendég létrehozása** gombra.

Tipp: ha a vendég a tableten maga tölti ki az adatlapot és írja alá a dokumentumokat, használd inkább a [tabletes vendégfelvételt](#8-tabletes-vendégfelvétel).

### 5.3. Mi van a vendégadatlapon?

Az adatlap fejlécében a név, a kártyaszám, a telefon és a **Digitális kártya** gomb. A fülek:

| Fül | Tartalom |
| --- | --- |
| **Áttekintés** | alapadatok szerkesztése (**Alapadatok mentése**), **Belső feljegyzések** (csak a munkatársak látják) |
| **Tagságok** | havi tagság létrehozása (**Egyedi havidíj (Ft/hó)**, **Fordulónap (1–28)**), **Szüneteltetés** / **Aktiválás**, havi esedékességek és hátralék |
| **Bérletek** | bérletek egyenleggel, lejárattal és hátralékkal; hosszabbítás, fagyasztás; bérletenként a belépések; bérlet-előzmények |
| **Belépések** | minden belépés: időpont, köredzés vagy kezelés, bérlet, rögzítő, állapot (sikeres / sztornózott / elutasított az okkal) |
| **Kezelések** | alkalomlevonások, **Levonás visszavonása** (indoklással) |
| **Befizetések** | a vendég befizetései |
| **Mérések** | testösszetétel és körméretek (**Mérés mentése**); a hibás mérés megerősítés után törölhető (adminisztrátor bármelyiket, munkatárs a sajátját) |
| **Fényképek** | kezelési állapotfotók feltöltése (automatikus tömörítéssel); a képre kattintva nagyban nyílik meg, lapozható |
| **Dokumentumok** | **Felvételi dokumentumok (PDF)** a tabletes vendégfelvételből, és régi típusú dokumentum kiküldése a `/tablet` aláíró nézetre |
| **Levelek** | egyéni levél a vendégnek és a levelezési előzmények (lásd [9.6](#96-hogyan-küldök-egyéni-levelet-egy-vendégnek)) |

Ha a vendég neme nincs megadva, az Áttekintés tetején figyelmeztetés jelzi: pótold, mert a csak nőknek szóló szolgáltatásokhoz kell.

### 5.4. Hogyan adom át a digitális kártyát?

1. Adatlap → **Digitális kártya** (vagy a vendég sorában a **⋯** menü).
2. Kattints a **Kártya letöltése (PNG)** gombra, és küldd el a képet a vendégnek. A telefonjáról felmutatva beolvasható.

### 5.5. Hogyan hosszabbítok vagy fagyasztok bérletet? (admin)

Adatlap → **Bérletek** fül. A hosszabbítás és a fagyasztás az admin joga: a recepció a fülön látja a bérleteket, az állapotukat, a fennmaradó alkalmakat és a belépéseket, de a **Módosítás indoka** mező és a gombok nem jelennek meg neki.

1. Ha kell, írd be a **Módosítás indoka** mezőbe az okot (pl. „igazolt hiányzás”).
2. Hosszabbítás: **+7 nap**, **+14 nap** vagy **+30 nap**.
3. Fagyasztás (betegség, utazás): **Fagyasztás**. Amikor a vendég visszatér: **Feloldás**. A lejárat a fagyasztott naptári napokkal hosszabbodik.

- Csak érvényes bérlet fagyasztható. A fagyasztott bérlettel a beolvasás elutasít.
- A **napijegy** nem hosszabbítható és nem fagyasztható.
- Az előzményekben látszik, ki fagyasztott vagy oldott fel.

### 5.6. Mit jelent a „Csak nőknek” szolgáltatás?

A **Csak nőknek** jelölésű szolgáltatás (pl. női köredzés) bérlete és tagsága **férfi vendégnek nem adható el**, és vele nem léptethető be (elutasítási ok: **Csak nőknek szóló bérlet**). Ha a vendég neme nincs megadva, a rendszer figyelmeztet, de nem tilt: pótold a nemet az adatlapon.

---

## 6. Bérletek, befizetések, pénzügy

### 6.1. Hogyan adok el bérletet?

1. Recepció → **Új bérlet**, vagy beolvasás után **Új bérlet eladása** / **Bérlet megújítás**, vagy a vendég sorában **Bérlet eladása**.
2. Ha még nincs kiválasztva, keresd meg a vendéget (név, vonalkód vagy telefonszám). Bérlet csak kiválasztott vendégnek adható el.
3. Válaszd ki a **Bérlettípus**t. A csak nőknek szóló bérlet férfi vendégnek nem választható.
4. Válaszd ki a **Fizetési mód**ot: **Bankkártya (POS)**, **Készpénz** vagy **Átutalás**.
5. **Részletfizetés:** ha a vendég most csak egy részt fizet, jelöld be a **Részletfizetés (most csak egy részt fizet)** négyzetet, és add meg a **Most fizetett összeg (Ft)** értéket. A ki nem fizetett rész hátralékként a bérlethez kerül, és a vendég adatlapján látszik.
6. Kattints a **Bérlet Eladása & Fizetés** gombra. A bérlet azonnal aktív, az összeg a napi kasszába kerül.

**Napijegy:** 1 alkalom, a vásárlás napján zárásig érvényes (a nyitvatartás szerint). Zárt napon és zárás után nem adható el.

### 6.2. Hogyan rögzítek befizetést?

Tagdíjhoz, bérlet-hátralékhoz vagy egyéb tételhez:

1. Recepció → **Befizetés**, vagy Pénzügy → **Befizetés rögzítése**, vagy a lejárt tagdíj sorában **Befizetés rögzítése**.
2. Válaszd ki, mihez tartozik: havi tagdíj, **Bérlet** (a hátralékkal) vagy **Egyéb**.
3. Írd be a **Fizetett összeg (Ft)** mezőbe az összeget (bármilyen pozitív, egész forintösszeg; részbefizetés és túlfizetés is rögzíthető).
4. Válaszd ki a fizetési módot, és kattints a **Befizetés rögzítése** gombra.

A bérlethez rögzített befizetés csökkenti a hátralékot.

### 6.3. Hogyan vonok le kezelést kézzel?

1. Recepció → **Alkalom levonása** (vagy a vendég sorában **Kezelés -1** / **Kezelés levonása**).
2. Válaszd ki a vendéget, a kezelést és a bérletet.
3. Kattints az **1 Alkalom Levonása & Üdvözlés** gombra.

Ha az ablak jelzi, hogy „Még nincs kezelés felvéve”, egy adminnak előbb fel kell vennie a kezelést a **Bérletek és termékek** oldalon.

### 6.4. Hogyan zárom a napi kasszát, és hogyan sztornózok fizetést?

Oldalsáv → **Pénzügy**.

- **Napi kassza:** **Napi összbevétel**, **Készpénz**, **Bankkártya**, **Átutalás**.
- **Lejárt tagdíjak** késési kategóriák szerint (1–5, 6–15, 15+ nap), soronként **Befizetés rögzítése**.
- **Mai tranzakciók:** téves eladásnál vagy rossz fizetési módnál kattints a sor **Sztornó** gombjára, és erősítsd meg. Az összeg kikerül a napi kasszából, a sor **Sztornózva** jelölést kap.

### 6.5. Hogyan veszek fel bérlettípust vagy szolgáltatást? (admin)

Oldalsáv → **Bérletek és termékek**.

A recepció itt csak olvas: látja a bérletsablonok és a szolgáltatások listáját (ár, alkalom, érvényesség, időtartam), de az **Új bérletsablon** és az **Új szolgáltatás** gomb csak az adminnak jelenik meg.

- **Bérletsablonok** → új sablon: **Melyik kezelésre szól** (kötelező; a bérletből csak erre vonható le alkalom), **Típus** (**Alkalom alapú**, **Időkorlátos, korlátlan**, **Napijegy**), **Alkalmak száma**, **Érvényesség (nap)**, **Ár (Ft)** → **Bérletsablon hozzáadása**.
- **Szolgáltatások és kezelések** → új szolgáltatás: kategória, **Időtartam (perc)**, **Listaár (Ft)**, és ha kell, **Csak nőknek** → **Szolgáltatás hozzáadása**.

---

## 7. Foglalások (online időpontfoglalás)

Oldalsáv → **Foglalások**. Az oldal felső kapcsolója: **Naptár**, **Várólista**, **Beállítások**.

### 7.1. Hogyan nézem a naptárt?

- **Nap**: az adott nap gépenként és kozmetikusonként, oszlopokban. **Hét (erőforrásonként)**: egy gép vagy erőforrás egész hete, oldalra görgetés nélkül. Keskeny kijelzőn a név rövidítve látszik; a foglalásra kattintva minden adat megjelenik.
- Lapozás: nyilak, **Ma**, vagy a **Nap választása** mező.
- A naptár valós időben frissül, ha valaki online vagy a recepción foglal.
- Szürkén látszik a zárva tartás, a munkaszüneti nap, a **Rendkívüli zárvatartás** és a **Gép letiltva** időszak.

### 7.2. Hogyan rögzítek foglalást a recepción?

1. Kattints az **Új foglalás** gombra.
2. Válaszd ki a vendéget és a **Kezelések** közül egyet vagy többet (több kezelés egymás után, a beállított sorrendben).
3. **Kezdés:**
   - **Időpont választása**: add meg a **Nap**ot, és válassz a **Szabad időpontok** közül;
   - **Most kezdődik**: a vendég azonnal beengedhető szabad helyre. Ha bejelölöd a **Megérkezett (az alkalom levonása a bérletből)** négyzetet, a levonás is megtörténik.
4. Ha kell: **Megjegyzés**. Különleges esetben: **Időkorlát felülírása (30 nap, 30 perc)**; a gépek kapacitása nem írható felül.
5. Kattints a **Foglalás rögzítése** (vagy **Beengedés rögzítése**) gombra.

### 7.3. Hogyan jelölöm a megérkezést, és hogyan helyezek át vagy mondok le foglalást?

Kattints a foglalásra a naptárban. Az ablakban látszik az időpont, a gép, az állapot, a vendég, a bérlet és a forrás (**Online foglalás**, **Recepció**, **Várólistáról**).

- **Megérkezett**: 1 alkalom levonódik a vendég bérletéből (ha van felhasználható bérlete).
- **Késik**: csak jelölés.
- **Nem jelent meg**: megerősítés után 1 alkalom levonódik.
- **Visszaállítás**: a jelölés és a levonás visszavonása.
- **Áthelyezés**: új nap és időpont a **Szabad időpontok az áthelyezéshez** közül → **Áthelyezés mentése**.
- **Lemondás**: megerősítés után a foglalás lemondva; a felszabaduló helyre a várólista kap ajánlatot.

A bérletből **csak megérkezéskor vagy „Nem jelent meg”-nél** vonódik le alkalom, pontosan egyszer.

### 7.4. Hogyan kezelem a várólistát?

**Várólista** nézet:

- Új jelentkező: **Új várólistás** → **Kezelés**, **Nap**, **Ettől**, **Eddig** → **Felvétel a várólistára**.
- Ha felszabadul egy hely, a rendszer e-mailben ajánlatot küld a következő várakozónak, és a helyet a beállított ideig (alapból 30 percig) neki tartja. A sor állapota ilyenkor: „Ajánlat: …-ig tartva”, egyébként **Várakozik**.
- **Törlés**: a jelentkezés törlése; ha élő ajánlata volt, a következő várakozó kap ajánlatot.

### 7.5. Hol állítom be a foglalási szabályokat?

**Beállítások** nézet. Ki mit lát:

| Kártya | Admin | Recepció |
| --- | --- | --- |
| Nyitvatartás és foglalási szabályok | módosít | nem látja |
| Kezelések és sorrend | módosít | nem látja |
| Gépek | letilt, enged | letilt, enged |
| Rendkívüli zárvatartás és gépletiltás | rögzít, töröl | rögzít, töröl |
| Munkaszüneti napok | módosít | nem látja |
| Google Naptár szinkron | újrapróbál | újrapróbál |

- **Nyitvatartás és foglalási szabályok:** naponta nyitás, zárás és utolsó kezdés; **Előre foglalható (nap)**, **Legkésőbb előtte (perc)**, **Online módosítás előtte (óra)**, **Várólistás tartás (perc)**, **Időpontok rácsa**, **Helyszín a levelekben** → **Mentés**.
- **Kezelések és sorrend:** kezelésenként foglalható-e, online foglalható-e; a nyilakkal a sorrend (több kezelésnél ebben a sorrendben követik egymást).
- **Gépek:** kapacitás (egyszerre kezelhető vendégek), gép letiltása.
- **Rendkívüli zárvatartás és gépletiltás:** **Kezdete**, **Vége**, **Érintett** (**A teljes stúdió** vagy egy gép), **Ok** → **Zárvatartás rögzítése**. Csak figyelmeztet: a meglévő foglalások nem változnak, az érintettekkel egyeztess.
- **Munkaszüneti napok:** a magyar ünnepnapok; ünnepnapon is nyitható. **Nap zárása** / **Visszanyitás** egy adott napra.
- **Google Naptár szinkron:** lásd [7.8](#78-google-naptár).

### 7.6. Hogyan foglal a vendég online? (`/foglalas`)

A vendég munkatársi belépés nélkül, a `/foglalas` oldalon foglal:

1. **1. Kezelések**: kiválasztja a kezelést vagy kezeléseket.
2. **2. Időpont**: napot és szabad időpontot választ. Ha nincs hely, **Jelentkezés a várólistára**.
3. **3. Adatok és véglegesítés**: név, e-mail, telefon, elfogadja az adatkezelési tájékoztatót (a szövege a jelölőnégyzet alatti linkről, új lapon nyílik) → **Foglalás véglegesítése**.

A **Belépés e-mailes kóddal** gombbal a már nyilvántartott vendég e-mailben kapott kóddal belép; ekkor látja a bérleteit és a foglalásait is. Módosítani és lemondani kétféleképpen lehet, a beállított határidőig: belépve a foglalás melletti **Módosítás vagy lemondás** linkkel, vagy a visszaigazoló levélben kapott linkkel (**Foglalás kezelése**).

### 7.7. Milyen e-maileket kap a vendég?

- visszaigazolás a foglalás után, benne a **Foglalás kezelése** linkkel;
- emlékeztető a kezdés előtt 24 órával;
- értesítés módosításkor és lemondáskor;
- várólistás ajánlat, amikor felszabadul egy hely (**Időpont lefoglalása** vagy **Nem kérem**);
- belépőkód, ha a `/foglalas` oldalon e-mailes kóddal lép be.

Ha egy foglalási levél elsőre nem megy ki, a rendszer magától újrapróbálja. A levelek állapota a **Levelezés** oldal naplójában látszik; a hibás levél onnan újraküldhető.

### 7.8. Google Naptár

A foglalások egyirányú szinkronja a Google Naptárba **az élesítés után működik**. Addig a Beállításokban **Nincs beállítva** látszik; ez nem hiba.

---

## 8. Tabletes vendégfelvétel

> **Fontos:** a tableten megjelenő tájékoztatók, nyilatkozatok és kérdőívek szövegei **jogi és szakmai felülvizsgálat alatt állnak** (helyőrzők). Az ilyen dokumentumokon a felületen **Jogi és szakmai felülvizsgálatra vár** jelölés látszik.

A vendég a tableten tölti ki az adatlapját és írja alá érintőceruzával a dokumentumokat; a recepció ellenőrzi és jóváhagyja. Oldalsáv → **Vendégfelvétel**.

### 8.1. Hogyan párosítom a tabletet? (egyszer kell)

1. Profilpanel → **Monitorok** → típus: **Vendégfelvételi tablet**, név megadása → **Párosító kód generálása**.
2. A tableten nyisd meg a `/tablet/intake` oldalt, írd be a kódot a **Párosító kód** mezőbe → **Párosítás**.
3. A tablet ezután „A tablet készen áll…” üzenettel várja a kitöltést.

### 8.2. Hogyan indítok vendégfelvételt?

1. **Vendégfelvétel** oldal → **Új vendégfelvétel**.
2. Válaszd ki: **Új vendég** vagy **Meglévő vendég**.
   - Új vendégnél elég a **Vezetéknév** és a **Keresztnév**; a **Születési dátum** és a **Telefonszám** a duplikáció ellenőrzéséhez segít. A többit a vendég adja meg.
   - Meglévő vendégnél keresd meg (név, vonalkód, telefon vagy e-mail). Meglévő vendégnél csak a hiányzó dokumentumokat kell kitöltenie.
3. Jelöld be a csomago(ka)t: **Köredzés**, **Hypoxi**.
4. Kattints az **Előkészítés** gombra.

**Lehetséges duplikátum:** ha a rendszer hasonló vendéget talál, felsorolja az egyezéssel (pl. név és születési dátum, telefonszám). Kattints az **Ez a vendég** gombra, ha ő az, vagy a **Mégis új vendég** gombra.

Az elindított felvétel a **Vendégfelvételek** listában jelenik meg; a sorra kattintva jobbra nyílnak a részletek.

### 8.3. Hogyan adom át a vendégnek?

A részletek **Átadás a vendégnek** részében két lehetőség van:

**A) Küldés a párosított tabletre**

1. Válaszd ki a **Párosított tablet**et (ha több van).
2. Kattints a **Küldés tabletre** gombra.
3. Megjelenik a **Kilépési kód**. Jegyezd meg: a tablet vendégmódjából csak ezzel lehet kilépni. **Rendben**.
4. A kitöltés azonnal megjelenik a tableten. Ha vissza akarod venni: **Vendégmód lezárása**.

**B) Vendégmód ezen az eszközön** (pl. ha a recepciós tabletet adod át)

1. Kattints a **Vendégmód ezen az eszközön** gombra.
2. Jegyezd meg a **Kilépési kód**ot, majd kattints az **Átadás a vendégnek** gombra.
3. A munkatársi munkamenet lezárul, az eszköz vendégmódba vált. A vendég csak a saját kitöltését látja, a munkatársi oldalak nem érhetők el.

Ha nincs párosított tablet, a rendszer jelzi: „a Monitorok oldalon párosíthatsz egyet”.

### 8.4. Mit tölt ki a vendég?

A vendég lépésenként halad (**Tovább**, **Vissza**), felül egy folyamatjelző mutatja, hol tart. A csomagtól függően:

- **Adatkezelési tájékoztató**
- **Személyes adatok** (név, születési dátum, telefon, e-mail, nem)
- profilkép (**Kép készítése**; kihagyható)
- **Hozzájárulás az egészségügyi adatok kezeléséhez**, **Egészségügyi kérdőív**
- Köredzésnél: **Köredzés – ellenjavallatok (hidraulikus gépek)**, **Köredzés – tagsági szerződés**
- Hypoxinál: **Hypoxi – ellenjavallatok**, **Hypoxi – tájékozott beleegyező nyilatkozat**
- **Önkéntes hozzájárulások**
- végül az aláírás: a vendég ujjal vagy érintőceruzával aláír (**Aláírás törlése** újrakezdéshez), és **Aláírás és beküldés**.

Beküldés után a tablet ezt írja: „Kérjük, add vissza a tabletet a recepciónak.” A felvétel állapota **Ellenőrzésre vár** lesz.

### 8.5. Hogyan lépek ki a vendégmódból?

1. A tableten kattints a **Kilépés (munkatárs)** gombra.
2. Írd be a **Kilépési kód**ot → **Kilépés**.
3. Ha a vendégmódot ezen az eszközön indítottad, utána újra be kell lépned munkatársként.

### 8.6. Hogyan ellenőrzöm és hagyom jóvá?

A **Vendégfelvétel** oldalon nyisd meg az **Ellenőrzésre vár** állapotú sort.

1. **Személyes adatok**: nézd át, szükség esetén javítsd → **Adatok mentése**.
2. **Mérések**: ha a felvételkor mértél, rögzítsd → **Mérések mentése**.
3. A kitöltött dokumentumok (verziószámmal) és a **Profilkép és aláírás** átnézése.
4. **Egészségügyi válaszok**: különleges adat, ezért alapból rejtett. Csak szükség esetén nyisd meg a **Megtekintés (naplózva)** gombbal; minden megtekintés az auditnaplóba kerül. A kockázatot jelző válaszokat a rendszer kiemeli („beszéld át a vendéggel”).
5. Döntés:
   - **Jóváhagyás**: a vendégprofil frissül (vagy új vendég jön létre), elkészülnek az aláírt PDF-ek. Állapot: **Aláírva, lezárva**.
   - **Visszaküldés javításra**: a vendég újra kitöltheti.
   - **Megszakítás**: megerősítés után a vendég kitöltése elvész, a tablet vendégmódja lezárul.

Az aláírt változat jóváhagyás után sem változik: amit a vendég aláírt, az marad meg.

**Állapotok:** **Előkészítve**, **Vendég kitölti**, **Ellenőrzésre vár**, **Jóváhagyva**, **Aláírva, lezárva**, **Hiba, újrapróbálható**, **Megszakítva**.

### 8.7. Mit tegyek, ha „Hiba, újrapróbálható” az állapot?

Ez azt jelenti, hogy a jóváhagyás után a PDF-ek elkészítése vagy mentése nem sikerült. A vendégprofil ilyenkor **már frissült**, csak a PDF-ek hiányoznak.

1. Nyisd meg a felvételt; a hiba oka piros sávban látszik.
2. Kattints a **Lezárás újrapróbálása** gombra.
3. Ha újra hibát ad, jelezd a rendszergazdának (a mentés beállítása hiányozhat).

### 8.8. Hogyan nyitom meg vagy küldöm el az aláírt PDF-et?

- A felvétel részleteiben az **Aláírt dokumentumok** alatt, vagy
- a vendég adatlapján: **Dokumentumok** fül → **Felvételi dokumentumok (PDF)**.

Dokumentumonként: **PDF megnyitása** (új lapon nyílik) vagy **Küldés e-mailben** (a vendég e-mail címére megy).

---

## 9. Levelezés

Oldalsáv → **Levelezés**. Fülek: **Sablonok**, **Automatikus levelek**, **Csoportos küldés**, **Elküldött e-mailek**. Az **Automatikus levelek** és a **Csoportos küldés** fület csak admin látja; sablont is csak admin szerkeszthet.

### 9.1. Hogyan készítek sablont?

1. **Sablonok** → **Új sablon** (vagy a listában egy sablonra kattintva szerkesztés).
2. **Sablon neve**, **Tárgy**, és a levél szövege. Az eszköztáron: félkövér, dőlt, felsorolás, hivatkozás, kép webcímről.
3. **Mező beszúrása**: személyre szabott mező, pl. `{{keresztnev}}`, `{{vezeteknev}}`, `{{teljes_nev}}`, `{{studio_nev}}`.
4. Jobbra élő előnézet mutatja a levelet egy mintavendéggel.
5. **Tesztlevél nekem**: kipróbálás a saját címedre. **Mentés**.

### 9.2. Hogyan kapcsolom be az automatikus leveleket?

**Automatikus levelek** fül; mindegyik külön kapcsolható, és csak sablonnal kapcsolható be:

- **Üdvözlő levél**: új vendég felvételekor, ha van e-mail címe. Szolgáltatási levél, hozzájárulás nélkül is kimegy.
- **Születésnapi levél**: a születésnapon 8 órától. Csak a hozzájáruló vendég kapja, leiratkozó linkkel.
- **Névnapi levél**: a névnapon 8 órától, ugyanígy.

Egy alkalomra egy vendég csak egy levelet kap.

### 9.3. Hogyan küldök csoportos levelet?

1. **Csoportos küldés** → **Címzettek**: szűrés szolgáltatás, **Bérlet vagy tagság** (**Mindegy**, **Van érvényes**, **Lejárt**, **Soha nem volt**) és **Utolsó látogatás** (**Járt az elmúlt … napban** / **Nem járt az elmúlt … napban**) szerint. A címzettlista azonnal látszik.
2. **Levél**: **Sablon betöltése**, vagy írd meg a tárgyat és a szöveget.
3. **Küldés** → erősítsd meg (**Küldés N címzettnek**). A küldés nem vonható vissza.

Csoportos levelet csak az a vendég kap, aki hozzájárult a hírlevelekhez és van e-mail címe; mindenki saját leiratkozó linket kap a láblécben.

### 9.4. Hol látom az elküldött leveleket, és mit jelent az óránkénti korlát?

**Elküldött e-mailek** fül: szűrhető **Keresés** (címzett vagy tárgy), **Állapot**, **Típus**, **Sablon**, **Ettől**, **Eddig** szerint.

- A levelek egy kimenő sorba kerülnek, és **óránkénti korláttal** mennek ki. A fejlécben látszik: „Az elmúlt órában N / korlát levél · várakozik: … · hibás: …”. Ha sok levél vár, az később megy ki, nem vész el.
- A hibás levél sorában **Újraküldés**.

### 9.5. Mit kell tudni a hozzájárulásról és a leiratkozásról?

- A marketing-hozzájárulást a vendégadatlap **Áttekintés** fülén jelölöd (**Hozzájárul a hírlevelekhez és köszöntőkhöz…**).
- A leiratkozó linkre kattintva a vendég belépés nélkül leiratkozhat; utána nem kap marketing levelet.

### 9.6. Hogyan küldök egyéni levelet egy vendégnek?

1. Vendégadatlap → **Levelek** fül.
2. Válassz **Sablon**t, vagy írd meg egyedileg.
3. **Levél küldése**. A levél a kimenő sorba kerül; alatta az **Előzmények** mutatja a vendég leveleit.

Ez szolgáltatási levél: a recepció is küldheti, és hozzájárulás nélkül is kimegy.

---

## 10. Újdonságok, verzió, Demó mód

- **Újdonságok** (oldalsáv alja): a legutóbbi változások típus szerint szűrhetően; a **Részletek** gombbal nyitható. Ha egy új oldal vagy funkció megtekinthető, a kártya gombja egyből oda visz.
- **Verzió:** a profilpanelben, a bejelentkezőoldalon és a Vendégmonitoron mindig a futó verzió látszik; a verziószámra kattintva verziónként lenyitható változáslista nyílik.
- **Demó mód** (oldalsáv alja, `/demo`; csak a demó címén, a stúdió éles címén nem látszik): tesztvendégekkel és virtuális vonalkódolvasóval gyakorolhatsz, az éles adatok nem változnak.

---

## 11. Gyakori kérdések

- **A vonalkódolvasó nem csinál semmit.**
  Kapcsold be a Recepció fejlécében a **QR csatorna** gombot (alapból ki van kapcsolva). Addig is beírhatod a kódot a **Vonalkódos beléptetés** mezőbe.
- **Nem kaptam belépőkódot.**
  Nézd meg a levélszemét mappát, majd kattints az **Új kód kérése** gombra. A kód 10 percig érvényes.
- **A Vendégmonitor kódot kér.**
  A párosítást bontották vagy a kód lejárt. Profilpanel → **Monitorok** → az eszköz sorában **Új kód kérése** vagy **Párosítás bontása, új kód**, és írd be az új kódot a monitoron.
- **Az „Online (N kijelző)” 0-t mutat, pedig fut a monitor.**
  Küldj **Teszt jel**et a Monitorok oldalról. Ha nem érkezik meg, frissítsd a monitor oldalát, vagy párosítsd újra.
- **A vendég csak kezelésre jött, de a csippantás után ablak nyílt meg.**
  Ez a kezelésválasztó (alkalmas bérlet): válaszd ki a kezelést, és kattints az **1 Alkalom Levonása & Üdvözlés** gombra ([4.4](#44-mi-történik-ha-a-vendégnek-alkalmas-bérlete-van-kezelésválasztó)).
- **A vendég tartozik, de ma rendezte.**
  Rögzítsd a **Befizetés**t; ha ez nem lehetséges, **Kivételes beengedés** indoklással ([4.5](#45-mit-tegyek-ha-a-belépést-elutasítja)).
- **Hogyan váltok sötét témára?**
  A fejléc Hold / Nap gombjával, a profilpanel **Téma** kapcsolójával, vagy a **Beállítások**ban. A Vendégmonitor kinézete nem változik.
- **Egy levél nem ment ki.**
  **Levelezés → Elküldött e-mailek**: ha várakozik, az óránkénti korlát miatt később megy ki; ha hibás, **Újraküldés**.
- **A vendégfelvétel „Hiba, újrapróbálható” állapotban maradt.**
  **Lezárás újrapróbálása** ([8.7](#87-mit-tegyek-ha-hiba-újrapróbálható-az-állapot)).
