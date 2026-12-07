# Tervek (`docs/plans/`)

A Koordinátor szál minden munkához (reggeli Jira áttekintés vagy eseti kérés) ide készít tervet, fájlnév: `ÉÉÉÉ-HH-NN.md` (több terv egy napon: `ÉÉÉÉ-HH-NN-<rövid-név>.md`). Folyamat: [`docs/WORKFLOW.md`](../WORKFLOW.md).

## Sablon

```markdown
# Terv — ÉÉÉÉ-HH-NN

Állapot: Jóváhagyásra vár | Jóváhagyva | Folyamatban | Lezárva

## Jegyek
| Jira | Cím | Típus | Méret | Függ |
| --- | --- | --- | --- | --- |
| TICKET-12 | ... | NEW_FEATURE | S/M/L | – |

## Worker bontás
- Worker A (párhuzamos): TICKET-12 — ág: TICKET-12, érintett: apps/web/src/features/...
- Worker B (A után): TICKET-13 — ág: TICKET-13, érintett: apps/api/src/modules/...

## Elfogadási feltételek
- ...
- gate.sh zöld

## Újdonságok bejegyzések
- TICKET-12 → NEW_FEATURE, link: receptionTab 'guests'
- TICKET-13 → FIX, link nélkül

## Nyitott kérdések a Megrendelőnek
- ...
```
