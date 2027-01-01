# ReformStudioSync — Kiadási jegyzék

A verziók a legújabbtól a legrégebbiig. A `demo` ágon gyűlő változások a következő verzió alá kerülnek, és a `main`-re kerüléskor válnak kiadássá (Git tag + GitHub Release). Az alkalmazáson belüli Újdonságok menü (és a bejelentkezőoldal verzió-ablaka) forrása: `apps/web/src/entities/release-note/model/releaseNotes.ts`. A verziószám egyetlen forrása a gyökér `package.json`; a kiadás menete: `docs/WORKFLOW.md` → „Kiadás”. Egy verzió szakasza: `bash scripts/release-notes.sh <verzió>`.

## v0.5 — a `demo`-n, a következő `main` kiadással élesedik

### Új funkciók és oldalak
- **Foglalás kezelése a vendég fiókjából:** az online foglalón e-mailes kóddal belépett vendég a foglalásai mellől, levél nélkül is módosíthat és lemondhat, a beállított határidőig. (TICKET-57)
- **Adatkezelési tájékoztató:** az online foglalóból megnyitható, belépés nélkül olvasható oldal (`/adatkezeles`). A szöveg tervezet, jogi ellenőrzésre vár. (TICKET-57)

### Fejlesztések
- **Megbízhatóbb foglalási levelek:** a visszaigazolás, az emlékeztető, a módosítás, a lemondás és a várólistás ajánlat hibánál magától újraküldődik, és a Levelezés naplójában követhető; az elkésett levél már nem megy ki. (TICKET-57)
- **Heti foglalási naptár:** a hét minden napja oldalra görgetés nélkül kifér a képernyőre; egy nap csak egyidejű foglalásoknál bomlik sávokra. (TICKET-57)
- **Béta build:** a stúdió éles címén (`main`) és a `beta` ágból készült változatban nem látszik a Demó mód és a recepció tesztkártyái; a demón minden megmarad. (TICKET-76)

### Javítások
- **Vendégválasztás befizetés, levonás és beléptetés előtt:** beolvasás nélkül a Befizetés és az Alkalom levonása ablak üres vendégválasztóval nyílik, a Beléptetés gyorsgomb pedig a kódmezőbe lép; eddig a lista első vendégét választották. Az adatlapról is indítható befizetés és levonás. (TICKET-71)
- **Egy belépés, egy üdvözlés:** ugyanazon kártya egyidejű beolvasásaiból egy látogatás rögzül, és a monitor egyszer köszön; az offline sor ismételt beküldése sem duplázza a belépést. (TICKET-79)
- **Megszakadt eladás dupla könyvelés nélkül:** a bérlet- vagy jegyeladás újrapróbálása ugyanazzal a kulccsal megy, így egy bérlet és egy befizetés keletkezik; két külön vásárlás továbbra is két tétel. (TICKET-80)
- **Megszakadt befizetés dupla könyvelés nélkül:** a Befizetés ablak újrapróbálása is ugyanazzal a kulccsal megy, így az összeg egyszer kerül a kasszába, és a hátralék egyszer csökken. (TICKET-80)
- **Bérlet csak a saját kezelésére:** új bérletsablonhoz kötelező a kezelés, kezelés nélküli sablon nem adható el; a Reformer-bérletek és a napijegy a Reformer Pilatesre szólnak. Napijegy zárt napon és zárás után nem adható el. Levonásnál a vendég bérletének kezelése a kijelölt, nem az első a listában. (TICKET-78)

## v0.4 — 2026-12-13

### Javítások
- **Vendégadatok stúdiónként elzárva:** a vendéghez kötött műveletek (mérés, fotó, dokumentum, belső megjegyzés, aláírásra váró dokumentumok, vendég és bérletei lekérése) csak a saját stúdió vendégeire működnek; egy másik stúdió munkatársa nem láthatja és nem módosíthatja őket, és a fotóhoz csak a saját stúdió kezelése választható. (PR #71, #73, #74)
- **Foglalási beállítások jogosultsága:** a nyitvatartást, a foglalási szabályokat, a kezelések sorrendjét és beállítását, valamint a munkaszüneti napokat csak az admin módosítja (a szerver is ellenőrzi); a gépletiltás, a zárvatartás és a napi foglalási munka a recepcióé is. A recepció a Beállításokban csak azt látja, amihez joga van. (TICKET-57)
- **Bérletek és termékek:** az új bérletsablon, az új szolgáltatás, a hosszabbítás és a fagyasztás gombja csak adminnak látszik; a szerver ezeket eddig is csak adminnak engedte. (TICKET-24)
- **Vendégmonitor:** a kódbekérő képernyő a Monitorok oldalra küld a párosító kódért. (TICKET-38)

## v0.3 — 2026-11-28

### Új funkciók és oldalak
- **Online időpontfoglalás:** új Foglalások oldal valós idejű napi és heti (gépenkénti) naptárral, várólistával és foglalási beállításokkal (nyitvatartás, munkaszüneti napok, zárvatartás, gépletiltás, kezelési sorrend). A vendégek a `/foglalas` oldalon belépés nélkül, vagy e-mailes kóddal belépve foglalhatnak; visszaigazolás, 24 órás emlékeztető és kezelőlink e-mailben. A kapacitás (közös HIEMT/Intimpad gép, 5 perc szünet) nem írható felül; bérletlevonás csak megérkezéskor vagy „Nem jelent meg”-nél, pontosan egyszer. Várólista 30 perces tartással, egyirányú Google Naptár szinkron. (TICKET-57)
- **Kozmetikai kezelések és helyben beengedés:** a kozmetikus saját oszlopot kap a napi naptárban (arckezelés, masszázs, laminálás, lifting, lézeres szőrtelenítés); a kozmetikai bérletből megérkezéskor 1 alkalom vonódik le. „Most kezdődik”: az új foglalás ablakában a vendég azonnal beengedhető szabad helyre. Az utolsó kezdés időpontja a Beállításokban állítható. (TICKET-59)
- **Napijegy:** külön bérlettípus, a vásárlás napján zárásig érvényes (a nyitvatartás szerint), nem hosszabbítható és nem fagyasztható. A meglévő „1 Alkalmas Napijegy” sablonok és jegyek napijeggyé váltak, a még érvényes jegyek lejárata nem rövidült. (TICKET-7)
- **Bérlet-hátralék (részletfizetés):** bérleteladáskor „Részletfizetés” jelöléssel a vendég most csak egy részt fizet; az adatlapon látszik az ár, a befizetett összeg, a hátralék és mióta áll fenn. A bérlethez rögzített befizetés csökkenti, a sztornó visszaállítja; beolvasáskor a recepció is jelzi. (TICKET-14)
- **Tabletes vendégfelvétel:** a Vendégfelvétel oldalon indított adatlapot (új vagy meglévő vendég; Köredzés, Hypoxi) a vendég a tableten tölti ki és írja alá érintőceruzával: adatkezelési tájékoztató, egészségügyi hozzájárulás és kérdőív, ellenjavallatok, tagsági szerződés, hozzájárulások, profilkép. Átadás ezen az eszközön vagy valós időben a párosított tabletre; a vendégmódból csak a munkatárs kódjával lehet kilépni. Duplikáció-figyelmeztetés, meglévő vendégnél csak a hiányzó dokumentumok. A recepció ellenőrzi (mérések, naplózott egészségügyi válaszok) és jóváhagyja: a vendégprofil frissül, az aláírt változat változatlanul megmarad, a PDF-ek (Noto Sans) a vendégprofilon megnyithatók és e-mailben elküldhetők. A szövegek jogi felülvizsgálatra váró helyőrzők. (TICKET-56)
- **Levelezés:** új menüpont sablonokkal (személyre szabható mezők, kép és hivatkozás, élő előnézet, tesztlevél), automatikus üdvözlő, születésnapi és névnapi levéllel (külön kapcsolhatók, egy alkalomra egy levél), csoportos küldéssel (szűrés szolgáltatás, bérletállapot és utolsó látogatás szerint, címzettlista, csak hozzájárulással, leiratkozó linkkel) és az elküldött e-mailek szűrhető naplójával. A levelek kimenő sorban, óránkénti korláttal mennek ki, a hibás újraküldhető. A vendégadatlapon új Levelek fül (egyéni levél, előzmények) és marketing-hozzájárulás; nyilvános leiratkozó oldal. (TICKET-55)
- **Belépés e-mailben kapott kóddal:** jelszó helyett a megadott e-mail címre érkező 6 jegyű kóddal lehet belépni; a kód 10 percig érvényes, és csak egyszer használható. (TICKET-35)
- **Új oldalsáv és Beállítások:** sötét, lebegő bal oldali menü; a nevedre kattintva felcsúszó panelből éred el a Beállításokat, a téma kapcsolót és a kijelentkezést. A téma mellett a felület színe is választható. (TICKET-28)
- **Monitorok oldal:** a vendégmonitorok és tabletek kezelése saját oldalt kapott, a profilpanelből érhető el. (TICKET-38)
- **Születésnapi köszöntés:** a születésnapos vendéget konfetti köszönti a Vendégmonitoron. (TICKET-36)
- **Vendég neme, női köredzés:** új vendég felvételekor a nem kötelező, a keresztnévből előtöltve (a meglévő vendégeknél a keresztnév alapján kitöltve). A csak nőknek szóló szolgáltatás (női köredzés) bérlete és tagsága férfi vendégnek nem adható el, és vele nem léptethető be; „nincs megadva” nemnél figyelmeztetés. Új szolgáltatásnál „Csak nőknek” jelölő. (TICKET-42)
- **Oldalbemutató:** új oldalon a sarokban felajánljuk, hogy megmutatjuk, mi hol van; a fejléc „?” gombjával bármikor újranézhető, a Beállítások → Súgó alatt minden bemutató újraindítható. A recepció mellett a Vendégek, Bérletek, Pénzügy, Újdonságok és Beállítások oldalon is, az újdonságokat pedig a helyükön mutatja meg. (TICKET-53, TICKET-54)

### Fejlesztések
- **Új navigáció:** a felső fülsor helyett bal oldali menü (Recepció, Vendégek, Bérletek és termékek, Pénzügy); minden résznek saját címe van, könyvjelzőzhető, és frissítés után ugyanott maradsz. (TICKET-21)
- **Megújult felület:** egységes kártyák, táblázatok, gombok és ablakok világos és sötét témában.
  - Recepció: felül gyorsműveletek és napi összesítő, alatta beolvasás, utoljára azonosított vendég, vendégkereső, mai kassza és mai érkezések. (TICKET-22)
  - Vendégek: áttekinthető táblázat (kártyaszám, név, telefon, bérlet, fennmaradó alkalmak, lejárat, állapot), soronként nyíló adatlap. (TICKET-23)
  - Pénzügy, Bérletek és termékek, Újdonságok, bejelentkezés és demó. (TICKET-24)
- **Levegősebb, átláthatóbb felület:**
  - nagyobb térközök és olvashatóbb táblázatok; a kapcsolatjelzők (QR csatorna, kijelzők, hang, tablet) a fejlécbe költöztek (TICKET-45);
  - rendezettebb recepciós pult: kiemelt Új vendég gomb, a ritkább műveletek a vendégkereső sorának „⋯” menüjében (TICKET-46);
  - legfeljebb két sor magas vendéglista, szakaszokra bontott adatlap (TICKET-47);
  - bérletsablon és szolgáltatás felvétele külön ablakban, olvashatóbb Pénzügy táblázatok (TICKET-48).
- **Elutasítás oka és gyorsgombok:** elutasított beolvasásnál látszik az ok (tartozás összeggel és napokkal, lejárt bérlet, elfogyott alkalmak, fagyasztás, szüneteltetett tagság), és a beolvasott vendéggel egy gombnyomásra jön a Befizetés, az Új bérlet vagy az Alkalom levonása. A kivételesen beengedett vendég jelölést kap a mai érkezések között, a lejárt bérlet a keresőben „Lejárt” / „Nincs alkalom” jelöléssel látszik. (TICKET-18)
- **Hibás mérés törlése:** a Mérések fülön megerősítés után törölhető; adminisztrátor bármelyiket, munkatárs a saját rögzítését. (TICKET-8)
- **Vendégfotók nagyban:** a Fényképek fülön a képre kattintva a teljes fotó nagyban nyílik meg, lapozható. (TICKET-52)
- **QR csatorna alapból kikapcsolva:** a fejléc „QR csatorna” gombjával kapcsolható be; a kód kézi beírása kikapcsolva is működik. (TICKET-50)
- **Tesztkártyák:** a tesztkörnyezetben a Vonalkódos beléptetés alatt kártyák próbálják ki a beléptetés eseteit; élesben nem jelennek meg. (TICKET-49)
- **Belépések a vendégadatlapon:** új „Belépések” fül (időpont, köredzés vagy kezelés, bérlet, rögzítő, állapot: sikeres / sztornózott / elutasított az okkal); a Bérletek fülön bérletenként is. (TICKET-40)
- **Szűrhető Újdonságok:** típus szerinti szűrés, kártyánként nyitható részletek. (TICKET-37)
- **Verziónkénti változáslista:** a bejelentkezésnél és a Vendégmonitoron mindig a futó verzió látszik; a verziószámra kattintva az Újdonságokból épülő, verziónként lenyitható lista nyílik (elöl a jelenlegi verzió). (TICKET-44)
- **Egységes hibaüzenetek:** minden hiba egyformán jelenik meg; lejárt bejelentkezésnél automatikusan a belépőoldalra visz. (TICKET-9)

### Javítások
- **Belépés tartozással:** 5 napnál régebbi tagdíj-elmaradásnál vagy bérlet-hátraléknál a beolvasás elutasít (az 5. napon még beenged), ismeretlen hátraléknál sem enged át csendben; „Kivételes beengedés” kötelező indoklással, naplózva. A Vendégmonitor a tartozást nem mutatja. (TICKET-15)
- **Gyorsgombok a beolvasott vendéggel:** a Befizetés és az Alkalom levonása ablak a beolvasott vendéggel nyílik, nem a lista első vendégével. (TICKET-18)
- **Vendégválasztó a bérleteladásban:** az Új bérlet, az alkalomlevonás és a befizetés ablakában név, vonalkód vagy telefonszám alapján kereshető a vendég; eladni csak kiválasztott vendégnek lehet. (TICKET-4)
- **Gyors gépelés a QR-olvasó mellett:** szövegmezőben a gyors gépelés nem akad be és nem indít téves beolvasást. (TICKET-5)
- **Új vendég a demóban:** a demó szimulátora és a Tesztvendégek lista újratöltés nélkül mutatja az újonnan felvett vendégeket. (TICKET-3)
- **Beolvasás alkalmas bérlettel:** ha a vendégnek csak alkalmas bérlete van, a csippantás után a kezelésválasztó ablak nyílik meg (előre kitöltve), és a levonás a megerősítéskor történik; nincs több ingyenes köredzés-belépés kezelésbérlettel. (TICKET-39)
- **Bérletfagyasztás:** feloldáskor naptári napok szerint hosszabbodik a lejárat; csak érvényes bérlet fagyasztható; az előzményekben látszik, ki fagyasztott vagy oldott fel. (TICKET-41)
- **Szolgáltatáshoz illő üdvözlés:** a Vendégmonitor és a recepció a szolgáltatás szerint köszönt (köredzés: „Jó edzést”, kezelés: „Kellemes kezelést”, kozmetika: „Kellemes kikapcsolódást”); „Női Köredzés” csak a csak nőknek szóló köredzésnél. (TICKET-43)
- **Vendégmonitor kapcsolat:**
  - valós kapcsolatállapot a fejlécben; a recepción bontott párosítás után a monitor azonnal a párosító kódot kéri (TICKET-32);
  - a törölt vagy új kódot kapott kijelző azonnal lekapcsolódik (TICKET-31);
  - az „Online (N kijelző)” csak a ténylegesen kapcsolódó monitorokat számolja (TICKET-30);
  - a monitor és a recepció tartósan kapcsolódva marad, az üdvözlés nem vész el (TICKET-29).
- **Adatvédett Vendégmonitor:** soha nem mutat tartozást vagy elutasítási okot. (TICKET-17)
- **Kezeléslevonás:** az „1 Alkalom Levonása & Üdvözlés” jelzi, mi hiányzik (vendég, kezelés, bérlet), és ha még nincs felvett kezelés. (TICKET-27)
- **Befizetés:** bármilyen pozitív, egész forintösszeg rögzíthető (pl. 3 000 Ft), érvénytelen összegnél hibaüzenet. (TICKET-25)
- **Pontos alkalomszám:** a hátralévő alkalmak mindig a ténylegesen levont, vissza nem vont kezelésekből számolódnak, sztornó után is. (TICKET-16)
- **Havi tagdíjak:** minden hónapban automatikusan esedékessé válnak, így a tartozások és a késési kategóriák pontosak. (TICKET-13)

## v0.2 — 2026-10-22

### Új funkciók és oldalak
- **Globális QR-kód és vonalkód olvasó:** a fizikai olvasó (USB / Bluetooth) minden megnyitott oldalon működik (`/reception`, `/monitor`, `/tablet`, `/demo`), fókusztól függetlenül; kereső- vagy űrlapmezőbe nem ír bele véletlenül; a magyar billentyűzetkiosztás miatt eltolt karaktereket javítja, és felismeri az URL-, JSON- és előtagos (`REFORM:100001`, `#100001`) kódokat; a fejlécben egy kattintással szüneteltethető.
- **Kétmódú Vendégmonitor:** a recepciós gép második kijelzőjén párosítás nélkül, önálló tableten / TV-n a recepción generált, 10 percig érvényes 6 jegyű kóddal. Kijelzők elnevezése, átnevezése, új kód, párosítás bontása és Teszt Jel küldése.
- **Köredzés és alkalmas kezelés:** havi tagsággal vagy időalapú bérlettel köredzésnél nincs levonás; alkalmas kezelésnél (pl. Hypoxi, Reformer) külön ablakban választható a kezelés és a bérlet (-1 alkalom), indoklással visszavonható. Az üdvözlés ideje 3–30 mp között állítható.
- **Havi tagságok és pénzügy:** tagságok (aktív, szüneteltetett, megszüntetett) és esedékességek; hátralék-kategóriák (1–5, 6–15, 15+ nap) recepciós figyelmeztetéssel; részbefizetés és célzott befizetés tagdíjhoz vagy bérlethez.
- **Bővített vendégkartoték:** testmérések (súly, testzsír%, izomtömeg, körméretek), automatikus WebP képoptimalizálás a vendégfotókhoz, belső megjegyzések és e-mail napló.
- **Tablet aláíró felület (`/tablet`):** GDPR és állapotfelmérő ívek aláírása.
- **Napi műszerfal:** születés- és névnapos vendégek, lejáró bérletek, szolgáltatás-megoszlás.

### Fejlesztések
- **Dupla csippantás elleni védelem:** a védelmi ablak 60 mp-ről 10 mp-re csökkent, egy kattintással felülbírálható.
- **Sötét téma:** jobb olvashatóság a kártyákon, jelvényeken és gombokon.

## v0.1 — 2026-10-20 (első verzió)

- **Recepció (`/reception`):** beléptetés vonalkóddal, automatikus bérletválasztással (időalapú bérlet, utána a leghamarabb lejáró alkalmas bérlet) és dupla lehúzás elleni védelemmel; visszaigazoló értesítések minden művelethez; egy kattintásos sztornó (beléptetés és fizetés) és bérletmegújítás; offline beolvasási puffer, amely a kapcsolat visszatérésekor automatikusan szinkronizál.
- **Vendégkartoték (`/guests`):** vendégfelvétel, bérlettörténet, felhasználási napló; digitális belépőkártya (Code-128 vonalkód + QR-kód, PNG letöltés és nyomtatás); bérlethosszabbítás (+N nap), fagyasztás és feloldás.
- **Valós idejű Vendégmonitor (`/monitor`):** a recepciós gép második kijelzőjén vagy párosított tableten; a képernyő nem alszik el.
- **Demó (`/demo`):** élő adatbázistól független próbakörnyezet virtuális vonalkódolvasóval és beágyazott monitor-előnézettel.
- **Bejelentkezés és sötét téma.**
