# E2E tesztek (Playwright, mock-módban)

Böngészős tesztek a fő recepciós folyamatokra. API és adatbázis nélkül futnak.

```bash
npx playwright install chromium   # egyszer
npm run test:e2e                  # összes teszt
npm run test:e2e -- e2e/check-in.spec.ts --headed   # egy fájl, látható böngészővel
npm run test:e2e:ui               # interaktív UI
npx playwright show-trace test-results/<teszt>/trace.zip   # hiba utáni trace
```

## Hogyan kerül a web mock-módba?

- A `playwright.config.ts` `webServer`-e a webet `VITE_API_URL=http://127.0.0.1:9/api`
  címmel buildeli (`.e2e-dist/`), és `vite preview`-val szolgálja ki a `5180`-as porton
  (`E2E_PORT`-tal módosítható). A 9-es portot a böngésző tiltja, így minden API-hívás
  azonnal `TypeError: Failed to fetch`-csel elhasal.
- A build `VITE_DEMO_MODE=true`-val készül. A `shared/api/client.ts` `request()`
  hálózati hibánál csak demó módban (ez a flag, vagy a `/demo` útvonal) vált a
  kliensoldali mock-motorra (`shared/api/mock-engine.ts`); élesben `COMMON.NETWORK`
  hibaüzenet jelenik meg. A mock-állapot a `localStorage`-ben van
  (`reform-studio-mock-sandbox-v4`), ezért minden teszt friss böngészőkontextusban,
  a kiinduló demóadatokkal indul.
- Az óra rögzített (`2026-03-10 12:00`, `e2e/fixtures.ts`): a mock-adatok a „most”-hoz
  képest készülnek, így a mai kassza és napló értékei futásonként azonosak.
- Biztonsági háló: az `e2e/fixtures.ts` minden `/api/...` kérést megszakít, így
  valódi API-címmel buildelt szerver mellett is a mock-motor fut.
- Dev szerver helyett azért preview, mert a Vite dev futás közbeni
  függőség-optimalizálása oldal-újratöltést okozott (flaky tesztek).

## Belépés mock-módban

A belépés e-mailben küldött kóddal megy (TICKET-35). Mock-módban nincs levél: az
`api.requestLoginCode` mock párja a demókódot (`123456`) adja vissza, a `/login`
kódlépése ki is írja, az `api.verifyLoginCode` párja pedig erre a kódra helyi
munkamenettel léptet be (`accessToken: 'local-session-token'`, a `reform-studio-auth`
kulcson), és a `/reception`-re visz. Ugyanebben a böngészőkontextusban a `/monitor` is
jogosult lesz. Belépés nélkül a `/monitor` a párosító nézetet mutatja. A `/demo` sandbox
belépés nélkül is működik. Segédfüggvény: `loginToReception()` az `e2e/fixtures.ts`-ben
(az E2E saját tesztmunkatársa: `e2e@reformstudio.test`).

Valódi API ellen a rögzített tesztkód az API `AUTH_FIXED_LOGIN_CODE` változója (csak
`NODE_ENV !== 'production'` mellett); ilyenkor a seed az E2E munkatársat is létrehozza.

## Mock-adatok, amelyekre a tesztek építenek

| Vonalkód | Vendég | Állapot |
|---|---|---|
| 100001 | Kovács Anna | havi tagság + 10 alkalmas Hypoxi (7 alk.) |
| 100002 | Nagy Péter | havi tagság, 3 napja lejárt 22 000 Ft-os tagdíj |
| 100003 | Szabó Eszter | havi tagság + 10 alkalmas Reformer (2 alk.) |
| 100005 | Varga Judit | nincs tagság, kimerült bérlet (0 alk.) |

## Socket.io stub (élő kapcsolat API nélkül)

Alapból a socket az elérhetetlen `VITE_WS_URL`-re csatlakozna, és csak a helyi
BroadcastChannel működik. Ahol a socket viselkedése a tét (pl. TICKET-29), az
`e2e/socketio-stub.ts` `installSocketIoStub(context)` a `context.routeWebSocket`-tel
elkapja a böngészőkontextus (a popupok is) socket.io kapcsolatait, és egy minimális
engine.io v4 szervert játszik: számolja a kapcsolatokat (kijelző / munkatársi), és
szerveroldali eseményt küld (`emit`) vagy bont (`disconnect`). A valódi gatewayhez
hasonlóan minden csatlakozás és bontás után `MONITOR_STATE`-et küld
(`announceState: false`-szal nem), a `rejectWith` kóddal pedig minden csatlakozást
elutasít (`MONITOR_AUTH_REJECTED`, majd bontás; TICKET-32). Csak az adott tesztben
kapcsold be, a többi teszt a stub nélkül fut: ott a monitor „Csak helyi szinkron”
feliratot mutat. Bekapcsolt stub mellett a monitor az állapotüzenet után „Élő Socket +
Helyi Szinkron Aktív” feliratot mutat, így az `expectMonitorIdle()` ott nem használható.

## Regressziós tesztek (`test.fixme`)

A TICKET-1–4 hibáira írt tesztek `test.fixme(...)`-vel kerültek be, és a nevük
a ticketszámmal kezdődik. A hibát javító ticketben a `fixme`-t `test`-re kell
cserélni, és a tesztnek zöldnek kell lennie. Jelenleg egy `test.fixme` sincs az E2E-ben. Egy-egy ticket tesztjei:
`npm run test:e2e -- -g "TICKET-2"`.
A javítással együtt írt regressziós tesztek (pl. TICKET-25) eleve `test`-ként
kerülnek be, a nevük ugyanígy a ticketszámmal kezdődik.

| Ticket | Fájl |
|---|---|
| TICKET-1 | `check-in.spec.ts` |
| TICKET-2 | `monitor.spec.ts` (a TICKET-32 óta `test`) |
| TICKET-3 | `guests.spec.ts` (a javítás a #58-ban, a tesztek a #75 óta `test`; a szimulátor vendégválasztóját megnyitva ellenőrzi, mert a zárt választó az opciókat nem rendereli) |
| TICKET-4 | `sell-pass.spec.ts` (a vendégválasztó szerepét a javítás dönti el, a lokátort ahhoz kell igazítani) |
| TICKET-25 | `record-payment.spec.ts` |
| TICKET-29 | `monitor.spec.ts` (socket.io stub) |
| TICKET-32 | `monitor.spec.ts` (socket.io stub, párosított kijelző) |
| TICKET-56 | `guest-intake.spec.ts` (vendégfelvétel: indítás PC-ről, vendégmód, aláírás, jóváhagyás, PDF a profilon) |
| TICKET-55 | `mailing.spec.ts` (sablon és előnézet, csoportos küldés, leiratkozó oldal) |
