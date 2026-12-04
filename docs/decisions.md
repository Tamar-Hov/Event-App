# docs/decisions.md · Kleist Events

Entscheidungen (Datum, was, warum). Diese Datei ist das Ziel des Kurzbefehls **„Doku"** aus `AGENTS.md`.

## Design-Richtung (ab F-001)

**Ruhig und editorial.** Warme, getönte Grundfläche statt reinem Weiß, kräftiger Bernstein-Akzent nur für Hauptaktionen und den aktiven Menüpunkt, Serif-Display-Schrift für Überschriften, viel Weißraum und klar getrennte Karten. Wird über alle Features hinweg durchgehalten (siehe „Design" in `AGENTS.md`).

## Entscheidungen

| Datum | Was | Warum |
|---|---|---|
| 2026-12-04 | Projekt-Setup: Next.js + Prisma 7 (SQLite) + Tailwind | Vorgabe aus `AGENTS.md`. Details in `docs/architecture.md`. |
| 2026-12-04 | Design-Richtung „ruhig und editorial" festgelegt | Vorgabe aus `AGENTS.md`: Richtung beim ersten Feature festlegen und durchhalten. |
| 2026-12-04 | Farbtokens in `app/globals.css`: warmes Off-White (`#f6f2ea`), Bernstein-Akzent (`#b45309`), gedeckte Status-Farben | Getönte Grundfläche statt Weiß/Grau, kein Standard-Indigo/Lila; Akzent sparsam. |
| 2026-12-04 | Schriften via `next/font`: Fraunces (Display) + Inter (Text) | Schrift mit Charakter, eigene Überschriftenschrift statt Systemschrift. |
| 2026-12-04 | F-001-Datenmodell: `Kunde` und `Event` als Prisma-Modelle, Enums `Eventtyp`/`Eventstatus` | Erste Entitäten aus `SPEC.md`; SQLite kennt keine Enums, Prisma legt sie als Text mit Client-Typen ab. |
| 2026-12-04 | F-001: Kunde direkt im Event-Formular wählen oder neu anlegen | Kein eigenes Stammdaten-Feature vorziehen (Kunden-Stammdaten sind F-008). |
| 2026-12-04 | F-001: Übersicht zeigt laufende Events zuerst, „Abgeschlossen" zuletzt, je Gruppe nach Datum | Priorität 1 aus `SPEC.md`: laufende Events im Blick. |
| 2026-12-04 | Tests mit Node-Test-Runner (`node --test`), keine Zusatz-Abhängigkeit | F-001 hat keine BR; die fachlichen Regeln des Ablaufs (Validierung, Übersicht) werden getestet. |
| 2026-12-04 | Test-Loader `test/support/loader.mjs`: löst `@/`-Alias und endungslose Importe, stubbt `next/cache` und `next/navigation` | So laufen Datenschicht und Server Actions unter `node --test` ohne eigenen Test-Runner. |
| 2026-12-04 | Jede Testdatei nutzt eine frische SQLite-Testdatei in `/tmp` und spielt alle Prisma-Migrationen ein | Tests sind isoliert und fassen `prisma/dev.db` nicht an. |
| 2026-12-04 | Tests decken jetzt auch `lib/event-data.ts` (CRUD gegen echte DB) und `app/events/actions.ts` (Validierung, Redirect, Statuswechsel) ab | Nicht nur reine Logik, sondern auch der tatsächliche Ablauf. |
| 2026-12-04 | Namenskonvention: Prisma-Modelle/Felder in camelCase (`eventNr`, `kundeNr`, `nachgespraechGefuehrt`), Oberfläche mit deutschen Labels | `SPEC.md` nutzt snake_case; camelCase passt zu TypeScript und vermeidet Umbenennungen in der Oberfläche. |
| 2026-12-04 | F-001: Formulare als Client-Komponente mit `useActionState` + Server Action, nach dem Speichern Redirect zur Detailseite | Post/Redirect/Get: kein Doppel-Absenden, Feldfehler direkt am Feld. |
| 2026-12-04 | F-001: Übersichts- und Detailseiten mit `force-dynamic` | Prisma/SQLite liest bei jeder Anfrage; so erscheinen Änderungen sofort, kein veraltetes Caching. |
| 2026-12-04 | F-001: Status-Schnellwechsel über kleine Formulare auf der Detailseite | Status ist der am häufigsten geänderte Wert; ein Klick statt ganzes Formular. |
| 2026-12-04 | `lib/event-data.ts` um `createKunde` ergänzt | Kunde kann im Event-Formular angelegt oder als Bestandskunde gewählt werden; Test deckt beides ab. |
