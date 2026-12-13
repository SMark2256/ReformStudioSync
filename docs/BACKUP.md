# ReformStudioSync — Adatbázis-mentés és visszaállítás

A v1.0 cél 4.3-as feltétele ([`plans/2026-12-11-v1-cel.md`](plans/2026-12-11-v1-cel.md)). A Megrendelő döntése (2026-12-13): a Supabase Free csomag marad, saját éjszakai dump készül.

## 1. Röviden

| | |
| --- | --- |
| **Mi készíti** | A [`.github/workflows/db-backup.yml`](../.github/workflows/db-backup.yml) GitHub Actions workflow („DB backup”). |
| **Mikor** | Naponta 01:30 UTC-kor (Budapesten télen 02:30, nyáron 03:30), és kézzel bármikor. A GitHub az ütemezett futást néha perceket késlelteti. |
| **Mit ment** | A Supabase adatbázis `public` sémáját: az összes alkalmazástáblát, enumot, indexet, triggert és függvényt, a Prisma `_prisma_migrations` táblájával együtt. `pg_dump` 17, custom formátum (`-Fc`). |
| **Hova** | A futás artifactjába (`reformstudio-db-<ÉÉÉÉ-HH-NN>T<óópp>Z`): egy `.dump.gpg` fájl és az SHA-256 ellenőrzőösszege. |
| **Titkosítás** | GPG szimmetrikus, AES256, a `BACKUP_PASSPHRASE` jelmondattal. Titkosítatlan dump nem hagyja el a runnert. |
| **Meddig** | 30 napig, utána a GitHub törli. |
| **Ellenőrzés** | Minden futás visszafejti a feltöltendő fájlt, és visszaállítja egy üres Postgres 17 konténerbe. Csak sikeres visszaállítás után kerül fel az artifact. |

### Mi nincs benne, és miért

- **`auth` séma:** a projekt saját bejelentkezést használ (`users`, `login_codes` a `public`-ban), a Supabase Auth üres.
- **`storage` séma:** csak a Storage-fájlok metaadata. Maguk a fájlok (a vendégfelvétel PDF-jei, `guest-documents` bucket) nincsenek az adatbázisban, így a metaadat a fájlok nélkül nem állítana vissza semmit. Lásd: [5. Ismert korlátok](#5-ismert-korlátok).
- **Szerepkörök, jogosultságok, a Supabase saját sémái** (`extensions`, `realtime`, `vault` stb.): ezeket egy új Supabase projekt magától létrehozza, a visszaállítás `--no-owner --no-privileges` módban fut.

## 2. A titkok beállítása (egyszer)

A repó publikus. A futások logjait és artifactjait bármely bejelentkezett GitHub-felhasználó látja, ezért a mentés csak titkosítva kerülhet fel, és a kapcsolati sztring csak titokként élhet.

1. **`BACKUP_DATABASE_URL`**: ugyanaz az érték, mint a Renderen a `DIRECT_URL` (Supabase → Project Settings → Database → Connection string → **Session pooler**, 5432-es port):
   ```
   postgresql://postgres.<PROJECT-REF>:<JELSZÓ>@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require
   ```
   - **Ne** a transaction pooler (6543-as port, `pgbouncer=true`) legyen: azon a `pg_dump` nem működik megbízhatóan. A workflow ilyenkor hibával megáll.
   - **Ne** a `db.<PROJECT-REF>.supabase.co` „Direct connection” legyen: Free csomagon az csak IPv6-on érhető el, a GitHub runnerein pedig nincs IPv6. A session pooler ugyanúgy egyetlen, tartós kapcsolat, a `pg_dump` számára egyenértékű.
   ```bash
   gh secret set BACKUP_DATABASE_URL   # a gh bekéri az értéket, nem kerül a shell előzményeibe
   ```
2. **`BACKUP_PASSPHRASE`**: legalább 20 karakteres, véletlen jelmondat. A workflow rövidebbet nem fogad el.
   ```bash
   openssl rand -base64 32             # ezt másold a jelszókezelőbe ÉS a titokba
   gh secret set BACKUP_PASSPHRASE
   ```
   **A jelmondatot a Megrendelő jelszókezelőjében is őrizni kell.** A GitHub titok utólag nem olvasható vissza. Jelmondat nélkül a mentések nem fejthetők vissza, vagyis használhatatlanok.
3. Ha a Supabase adatbázis jelszava megváltozik, a `BACKUP_DATABASE_URL`-t is frissíteni kell, nem csak a Render változóit.
4. Ha a jelmondatot lecseréled, a régi még 30 napig kell a korábbi artifactokhoz. Addig maradjon meg a jelszókezelőben, dátummal megjelölve.

## 3. Futtatás és ellenőrzés

- **Ütemezve:** a GitHub csak az alapértelmezett ágon (`main`) indít ütemezett futást. Az éjszakai mentés így a workflow `main`-re kerülése után indul.
- **Kézzel:** a GitHub a kézi indítást (`workflow_dispatch`) is csak akkor engedi, ha a workflow fájl az alapértelmezett ágon (`main`) megvan. Utána bármely ág saját változata indítható a `--ref` kapcsolóval:
  ```bash
  gh workflow run db-backup.yml --ref main   # vagy --ref demo
  gh run list --workflow db-backup.yml --limit 5
  gh run watch <RUN-ID>
  ```
  A böngészőben: Actions → DB backup → Run workflow.
- **Mit nézz meg:** a futás összefoglalóján egy táblázat jelenik meg (a táblák és a `_prisma_migrations` sorainak száma a forrásban és a visszaállított példányban, a fő táblákról csak az, hogy van-e bennük adat, mert a repó publikus és a sorszám üzleti adat; a titkosított fájl SHA-256-ja). Adat vagy kapcsolati sztring nem kerül a logba.
- **A futás elbukik, ha:** hiányzik valamelyik titok; a kapcsolat a transaction poolerre mutat; a szerver főverziója nem 17; a `pg_dump` vagy a `pg_restore` hibát ad; a visszaállított táblák vagy migrációk száma eltér a forrásétól; nincs lefutott migráció; vagy a `users` tábla üres.
- **Értesítés:** sikertelen futásnál a GitHub e-mailt küld annak, aki a workflow-t utoljára módosította (ütemezett futásnál), illetve aki kézzel indította. Ezt a GitHub értesítési beállításai (Settings → Notifications → Actions) szabályozzák.

## 4. Visszaállítás lépésről lépésre

Kell hozzá: `gh`, `gpg`, és Postgres 17-es kliens (`pg_restore`, `psql`). Ha nincs helyben telepítve, a `postgres:17` Docker-kép is jó (lásd a 4.3 végén).

### 4.1. A mentés letöltése

```bash
gh run list --workflow db-backup.yml --status success --limit 10   # válaszd ki a futást
gh run download <RUN-ID> --dir ./restore
cd restore/reformstudio-db-*/
sha256sum -c *.sha256                                             # "OK" kell
```

### 4.2. Visszafejtés

```bash
gpg --decrypt --output backup.dump reformstudio-db-*.dump.gpg     # bekéri a jelmondatot
pg_restore --list backup.dump | head                              # gyors ép-e próba
```

A `backup.dump` titkosítatlan egészségügyi adat: ne commitold, ne töltsd fel sehova, a végén töröld.

### 4.3. Visszaállítás

**Előtte:** állítsd le az API-t, hogy ne írjon az adatbázisba (Render → `reform-studio-api` → Suspend), vagy legalább tudd, hogy a mentés óta keletkezett adatok elvesznek.

Válaszd ki a célt:

- **(a) Új Supabase projekt (ajánlott, ha a régi elveszett vagy sérült).** Hozd létre ugyanabban a régióban (`eu-central-1`), és vedd ki a session pooler kapcsolati sztringjét (lásd 2. pont, 1. lépés). Az új projekt `public` sémája üres.
- **(b) A meglévő adatbázis felülírása.** Csak akkor, ha a projekt maga ép, csak az adat rossz. A `--clean --if-exists` a mentésben szereplő objektumokat eldobja és újra létrehozza. A mentés óta létrehozott *új* táblák megmaradnak.

```bash
export TARGET_URL='postgresql://postgres.<ÚJ-REF>:<JELSZÓ>@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require'

# A public sémát a cél már tartalmazza, és a Supabase publikációját sem állítjuk vissza.
pg_restore --list backup.dump | grep -vE ' SCHEMA - public | PUBLICATION( TABLE)? ' > restore.list

# (a) új, üres adatbázisba:
pg_restore --dbname="$TARGET_URL" --no-owner --no-privileges \
  --single-transaction --exit-on-error --use-list=restore.list backup.dump

# (b) meglévő adatbázis felülírása: ugyanez, plusz --clean --if-exists
pg_restore --dbname="$TARGET_URL" --no-owner --no-privileges --clean --if-exists \
  --single-transaction --exit-on-error --use-list=restore.list backup.dump
```

A `--single-transaction` miatt hiba esetén semmi nem változik a célban.

Docker-változat, ha nincs helyi Postgres 17 kliens (a mappát a konténer `/work`-ként látja):

```bash
docker run --rm -it -e TARGET_URL -v "$PWD:/work" -w /work postgres:17 \
  sh -c 'pg_restore --list backup.dump | grep -vE " SCHEMA - public | PUBLICATION( TABLE)? " > restore.list &&
         pg_restore --dbname="$TARGET_URL" --no-owner --no-privileges \
           --single-transaction --exit-on-error --use-list=restore.list backup.dump'
```

### 4.4. Ellenőrzés

```bash
psql "$TARGET_URL" -c "select count(*) from public._prisma_migrations where finished_at is not null and rolled_back_at is null"
psql "$TARGET_URL" -c "select (select count(*) from public.users) users, (select count(*) from public.guests) guests, (select count(*) from public.visits) visits"
```

A migrációk száma egyezzen az `apps/api/prisma/migrations` mappáinak számával (vagy a mentés idején érvényes számmal), a fő táblákban legyen adat (a pontos sorszámot a futás összefoglalója szándékosan nem mutatja).

### 4.5. Az API átállítása

Csak az (a) esetben kell, a (b)-nél a kapcsolat nem változik.

1. Render → `reform-studio-api` → Environment:
   - `DATABASE_URL`: az új projekt **transaction pooler** címe (6543, `?pgbouncer=true&connection_limit=5`), lásd [`INSTALLATION_GUIDE.md`](INSTALLATION_GUIDE.md) 3.1;
   - `DIRECT_URL`: az új projekt **session pooler** címe (5432).
2. Ha a vendégfelvételi PDF-ek tárolása be van kötve: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` az új projektből, és az új projektben a `guest-documents` privát bucket létrehozása (a régi fájlok nem jönnek át, lásd 5.).
3. Mentés, redeploy (vagy Resume, ha fel volt függesztve). Induláskor a `prisma migrate deploy` fut. A visszaállított `_prisma_migrations` miatt csak a mentés utáni, még le nem futott migrációkat alkalmazza.
4. `GET /api/health` legyen rendben, utána bejelentkezés és egy vendég megnyitása a demón.
5. A GitHubon frissítsd a `BACKUP_DATABASE_URL`-t az új `DIRECT_URL`-re, és indíts egy kézi mentést (3.), hogy az éjszakai mentés az új adatbázisról menjen.
6. Töröld a helyi `backup.dump` és `restore.list` fájlt.

## 5. Ismert korlátok

- **A Storage-fájlok nincsenek a mentésben.** A vendégfelvétel aláírt PDF-jei a Supabase Storage `guest-documents` bucketjében vannak, nem az adatbázisban. Ha a Supabase projekt elveszik, ezek is elvesznek. A mentés csak az adatbázis-sorokat tartalmazza, a fájlok nélkül a hozzájuk tartozó letöltési link nem működik. Megoldás később: a bucket külön mentése (pl. a Storage S3-kompatibilis API-jával egy második lépésben, ugyanígy titkosítva).
- **A Free csomag szüneteltetése.** A Supabase egy hét inaktivitás után szüneteltetheti a Free projektet. Ilyenkor az éjszakai mentés kapcsolódási hibával elbukik (ez egyben jelzés is), és a Supabase dashboardon kell visszaindítani. Hogy a napi mentés aktivitásnak számít-e, nem garantált; az ébren tartás az UptimeRobot dolga ([`INSTALLATION_GUIDE.md`](INSTALLATION_GUIDE.md) 3.4).
- **Az ütemezett workflow-k leállítása.** Publikus repóban a GitHub 60 nap commit nélküli időszak után kikapcsolja az ütemezett workflow-kat (e-mailben szól). Ilyenkor Actions → DB backup → Enable workflow.
- **30 nap, egy hely.** A mentések csak a GitHubon élnek, 30 napig. Ha a GitHub-fiók vagy a repó elérhetetlenné válik, a mentések is. Hosszabb megőrzéshez a havi egy mentést érdemes letölteni és (titkosítva) máshol is tárolni.
- **Napi mentés, nem pontos időpontra visszaállítás.** Legrosszabb esetben a legutóbbi éjszakai mentés óta (legfeljebb kb. egy nap) keletkezett adat elveszik. A pontos időpontra visszaállítás (PITR) fizetős Supabase csomaggal érhető el.
- **A szerver frissítése.** Ha a Supabase a projektet Postgres 18-ra emeli, a workflow verzióeltérés-hibával megáll. Ilyenkor a `PG_IMAGE`, `PG_MAJOR` és a service kép verzióját kell emelni.
