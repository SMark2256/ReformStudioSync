---
name: reform-ticket
description: >
  ReformStudioSync Jira-ticket (TICKET-NN, reformstudiosync.atlassian.net) végigvitele:
  ticket beolvasása, terv, jóváhagyás után implementáció a saját `TICKET-NN` ágon,
  quality gate (typecheck, teszt, FSD lint, build), review, commit, majd PR a
  `demo` ágra, ott teszt, és sikeres teszt plusz „oké” után PR a `demo`-ról a
  `main`-re. Közben a Jira-ticket státuszát is lépteti (Teendő → Folyamatban →
  Ellenőrzés alatt → Kész). Használd mindig, ha a felhasználó TICKET-ticketet említ (TICKET-NN vagy Ticket-NN)
  vagy ad („vidd végig a TICKET-12-t”, „csináld meg a TICKET-5-öt és a TICKET-6-ot”,
  „hol tart a TICKET-12”, „mehet a demo PR”, „tesztelve, mehet a main-re”), vagy
  ha ReformStudioSync feladatot ticketből, ágon, PR-ral kell lezárni, akkor is,
  ha a „ticket” vagy „Jira” szó nem hangzik el, csak egy TICKET-szám.
---

# reform-ticket

Olvasd el és kövesd a repó gyökeréhez viszonyított [`.agents/skills/reform-ticket/SKILL.md`](../../../.agents/skills/reform-ticket/SKILL.md) fájlt. A hozzá tartozó segédanyagokat és szkripteket ugyanott találod.
