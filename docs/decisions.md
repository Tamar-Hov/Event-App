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
| 2026-12-04 | F-002-Datenmodell: `Dienstleister` und `Buchung` als Prisma-Modelle, Enums `Buchungsstatus` und Gewerkeliste als Konstante | Entitäten aus `SPEC.md`; SQLite kennt keine Enums, Prisma legt sie als Text ab. |
| 2026-12-04 | F-002: „wesentlich" = jede Buchung des Events (kein Auswahlfeld) | Klärung mit der Inhaberin: für jedes Event zählen alle gebuchten Dienstleister für die 21-Tage-Frist. |
| 2026-12-04 | F-002: Dienstleister im Buchungsformular wählen oder neu anlegen | Wie beim Kunden in F-001; sofort nutzbar, keine Stammdatenpflege vorziehen (das ist F-007). |
| 2026-12-04 | BR2 als reine Funktion `pruefeBuchungsfrist` in `lib/buchungen.ts` | Frist 21 Tage vor dem Event; Zustände erfuellt/offen/bald/ueberfaellig, dadurch gut testbar und in der Oberfläche nur Darstellung. |
| 2026-12-04 | F-002: Status-Schnellwechsel je Buchung über kleine Formulare auf der Detailseite | Gleiches Muster wie beim Event-Status; ein Klick statt Formular. |
| 2026-12-04 | F-002: Warnfenster „bald" = 7 Tage vor der 21-Tage-Frist | `SPEC.md` nennt nur die 21-Tage-Grenze; die Vorwarnung ist eine eigene Festlegung, damit die Inhaberin rechtzeitig nachfassen kann. |
| 2026-12-04 | F-003-Datenmodell: `Event.budgetFreigabe`/`budgetFreigabeAm`, `Buchung.istZusatzleistung`/`kundenFreigabe` | Sperre braucht einen Freigabe-Status, Zusatzleistungen ein Häkchen für die Kundenzustimmung. |
| 2026-12-04 | F-003: Kennzahlen geplant/verplant/ausgegeben/offen als reine Funktion `berechneBudget` in `lib/budget.ts` | BR3 ist rechenlastig; getrennt von der Oberfläche gut testbar, gleiches Muster wie `lib/buchungen.ts`. |
| 2026-12-04 | F-003: Ampel unter 85 % ok, ab 85 % Warnung, ab 100 % Sperre | BR3. „Ausgegeben" = Summe der Buchungen mit Status `bezahlt`. |
| 2026-12-04 | F-003: 500-€-Grenze pro Event kumuliert, nicht je Leistung | Klärung mit der Inhaberin: Summe aller Zusatzleistungen eines Events; bis 500 € entscheidet sie allein, darüber Zustimmung des Kunden. |
| 2026-12-04 | F-003: Kundenzustimmung als Häkchen je Zusatzleistung (`Buchung.kundenFreigabe`) | Klärung mit der Inhaberin: Zustimmung wird festgehalten, damit nachvollziehbar bleibt, ob sie vorliegt. |
| 2026-12-04 | F-003: Sperre ab genau 100 %, Freigabe durch die Inhaberin per Button, Aufhebung möglich | Klärung mit der Inhaberin. Freigabe ist jederzeit zurücknehmbar. |
| 2026-12-04 | F-003: Sperre und Zusatzleistungsgrenze werden in `createBuchungAction` erzwungen | Die Regel gilt für den Ablauf, nicht nur die Anzeige; so kann keine Buchung die Grenze umgehen. |
| 2026-12-04 | BR3-Tests in `test/budget.test.ts` (13 Fälle) plus 4 Ablauffälle in `test/buchung-actions.test.ts` | `AGENTS.md`: für jede Business Rule mindestens ein Test; deckt Kennzahlen, Ampel, Sperre/Freigabe, Zusatzgrenze und Randfälle ab. |
| 2026-12-04 | F-004-Datenmodell: `Nutzer` (mit `rolle`) und `Aufgabe` als Prisma-Modelle, Enums `Nutzerrolle`, `Aufgabenart`, `Aufgabenstatus`; dazu die n:m-Beziehung `Event ↔ Nutzer` | Entitäten aus `SPEC.md`; erste Einführung der Rollen (Backlog: kein eigenes Rollen-Feature). Die n:m-Tabelle ist die Grundlage für den rollenbasierten Zugriff ab F-005/F-011. |
| 2026-12-04 | F-004: Termine sind Aufgaben mit `art = "Termin"` (Begehung, Briefing, Eventtag) | `SPEC.md` führt Termine als Aufgaben mit derselben Fälligkeits-/Statuslogik; keine eigene Entität nötig. |
| 2026-12-04 | F-004: `Aufgabe.tageVorEvent` als zusätzliches Feld; gesetzt heißt „X Tage vor Event“, sonst festes Datum | BR5 (F-009) zieht „X Tage vor Event“-Fristen automatisch nach; dafür muss die Regel am Datum hängen, nicht nur ein berechnetes Datum sein. Bewusste Erweiterung der SPEC-Entität `Aufgabe`. |
| 2026-12-04 | F-004: Nutzer im Aufgaben-Formular wählen oder neu anlegen | Gleiches Muster wie Kunde (F-001) und Dienstleister (F-002); keine Stammdatenpflege vorziehen. |
| 2026-12-04 | F-004: BR5 nur vorbereitet, nicht vollständig umgesetzt (Fristberechnung + Zustände `offen`/`bald`/`ueberfaellig` in `lib/aufgaben.ts`) | Der volle Ablauf „Eventdatum ändern“ ist F-009; F-004 legt die Fristdaten und die reine Berechnung an, damit F-009 darauf aufsetzen kann. |
| 2026-12-04 | F-004-Tests in `test/aufgaben.test.ts` (Fristberechnung, Zustände, Sortierung, Validierung) und `test/aufgabe-actions.test.ts` (Ablauf gegen echte DB) | `AGENTS.md`: für jede Business Rule mindestens ein Test; deckt BR5 (Fristberechnung) und den Ablauf ab. |
| 2026-12-04 | F-004: Warnfenster „bald" = 7 Tage vor der Fälligkeit (`BALD_TAGE`), gleiche Festlegung wie bei Buchungen | `SPEC.md` nennt keine Vorwarnzeit; einheitlich zu F-002, damit die Inhaberin rechtzeitig nachfassen kann. |
| 2026-12-04 | F-005-Datenmodell: `Zahlung` (event, optional buchung, richtung, zahlungsart, betrag, faelligkeit, status, bezahltAm), Enums `Zahlungsrichtung`/`Zahlungsart`/`Zahlungsstatus` | Entität aus `SPEC.md`; die Buchungsverknüpfung verbindet ausgehende Zahlungen mit der Buchung („eine Wahrheit“). |
| 2026-12-04 | F-005: Anzahlung = 30 % des `gesamtbudget`, Restzahlung = `gesamtbudget` − Anzahlung, fällig 14 Tage vor dem Event | BR1; Basis ist das geplante Budget (Kundenzahlung), mit der Inhaberin bestätigt. |
| 2026-12-04 | F-005: BR1 ab Buchungsstatus „zugesagt“ als Warnung mit bewusster Bestätigung, nur „angefragt“ ist ohne Anzahlung erlaubt | Wunsch der Inhaberin: kein harter Block (hart gesperrt wird nur das Budget ab 100 %, BR3); die Warnung wird im Statuswechsel bewusst bestätigt. |
| 2026-12-04 | F-005: Kundenzahlungen (eingehend) zählen nie zu „ausgegeben“ | „Ausgegeben“ bleibt die Summe der bezahlten Dienstleister-Buchungen (F-003); keine doppelte Wahrheit. |
| 2026-12-04 | F-005: „Eine Wahrheit“ — Buchung ist bezahlt, wenn sie mindestens eine ausgehende Zahlung hat und alle ausgehenden Zahlungen bezahlt sind; sonst `geleistet`, ohne ausgehende Zahlungen unverändert | Wunsch der Inhaberin; `syncBuchungStatusAusZahlungen` in `lib/event-data.ts`, bei Anlegen und Statuswechsel einer Zahlung. |
| 2026-12-04 | F-005: Fristzustände der Zahlung (`offen`/`bald`/`ueberfaellig`/`bezahlt`) mit Vorwarnfenster 7 Tage | `SPEC.md` nennt keine Vorwarnzeit; einheitlich zu F-002/F-004. |
| 2026-12-04 | F-005: Schnellaktionen „Anzahlung (30 %)“ und „Restzahlung“ belegen Betrag und Fälligkeit vor | Der häufigste Ablauf in zwei Klicks; Werte kommen aus den reinen BR1-Funktionen. |
| 2026-12-04 | F-005-Tests in `test/zahlungen.test.ts` (30 %, 14-Tage-Frist, Zustände, Validierung, „eine Wahrheit“, BR1-Warnung) und `test/zahlung-actions.test.ts` (Ablauf gegen echte DB) | `AGENTS.md`: für jede Business Rule mindestens ein Test; deckt BR1 und die Zahlung/Buchung-Kopplung ab. |
| 2026-12-04 | BR5-Tests in `test/br5.test.ts` (reine Fristfunktionen) und `test/br5-actions.test.ts` (echte Datumsänderung gegen die Test-DB) | `AGENTS.md`: für jede Business Rule mindestens ein Test. Sichert, dass sich Restzahlung (14 Tage), Cutoff (21 Tage) und „X Tage vor Event“ mit dem Eventdatum verschieben, feste Daten aber unangetastet bleiben. Der volle Änderungs-Ablauf bleibt F-009. |
| 2026-12-13 | F-009: kein neues Datenmodell/Feld, nutzt `Event.eventdatum`, `Aufgabe.tageVorEvent` und `Zahlung.faelligkeit` | BR5 lässt sich mit den vorhandenen Feldern abbilden; die Restzahlung ist die einzige gespeicherte, regelgebundene Frist. |
| 2026-12-13 | F-009: reine Funktion `ermittleDatumsauswirkung` in `lib/datumsaenderung.ts` | Listet die mitverschobenen rechnerischen Fristen (Restzahlung, Cutoff, „X Tage vor Event“) und die Hinweise (feste Termine, andere Zahlungen, keine Nachricht nach außen); gut testbar. |
| 2026-12-13 | F-009: `aendereEventdatum` in `lib/event-data.ts` setzt das Eventdatum und zieht die Restzahlung (14 Tage) in einer Transaktion nach | Restzahlung ist die einzige gespeicherte rechnerische Frist; „X Tage vor Event“ und Cutoff berechnen sich beim Lesen aus dem Eventdatum. |
| 2026-12-13 | F-009: Datum nur änderbar, solange das Event nicht `Abgeschlossen` ist; sonst Karte gesperrt mit Hinweis | Wunsch der Inhaberin. |
| 2026-12-13 | F-009: Datumsfeld aus dem Bearbeiten-Formular entfernt (Anzeige + Hidden-Feld), Datum nur noch über die Karte „Datum ändern“ | Eine einzige Bedienstelle, kein stiller Bypass am Verschiebe-Ablauf vorbei. |
| 2026-12-13 | F-009: direkte Änderung mit anschließendem Hinweis (altes Datum als Query-Parameter) statt Vorschau/Bestätigung | Wunsch der Inhaberin. |
| 2026-12-13 | F-009-Tests in `test/datumsaenderung.test.ts` (reine Auswirkung) und `test/datum-actions.test.ts` (Ablauf + Sperre gegen echte DB) | `AGENTS.md`: für jede Business Rule mindestens ein Test; deckt BR5 ab. |
| 2026-12-13 | F-006-Datenmodell: `Dokument` (event, optional buchung, bezeichnung, dokumentart, ablageart, ablageort), Enums `Dokumentart` (Vertrag, Angebot, Bestaetigung, Rechnung) und `Ablageart` (digital, physisch) | Entität aus `SPEC.md`; SQLite kennt keine Enums, Prisma legt sie als Text ab. |
| 2026-12-13 | F-006: `bezeichnung` als zusätzliches Feld, in `SPEC.md` nachgetragen | Kurzer Titel macht die Dokumentliste lesbar (mit Rückfrage ergänzt). |
| 2026-12-13 | F-006: `buchung` optional (wie bei `Zahlung`) | Nicht jedes Dokument gehört zu einer Buchung (z. B. Kundenvertrag); Rechnungen ohne Buchung sind „ohne Zuordnung“. |
| 2026-12-13 | F-006: physisches Original braucht einen Ablageort (Pflicht nur bei `ablageart = physisch`) | Der Hinweis auf das Papier-Original ist nur nützlich, wenn der Ort bekannt ist. |
| 2026-12-13 | F-006: „offene Rechnung“ = Rechnung, deren Buchung noch nicht `bezahlt` ist; ohne Buchung „ohne Zuordnung“, zählt nicht | Nutzt den bestehenden Buchungs-/Zahlungsstand (F-005, „eine Wahrheit“) statt einer zweiten Wahrheit. |
| 2026-12-13 | F-006: reine Regeln in `lib/dokumente.ts` (`validateDokumentInput`, `istPhysischesOriginal`, `originalHinweis`, `istRechnungOffen`, `zaehleOffeneRechnungen`, `sortiereDokumente`) | Gut testbar, in der Oberfläche nur Darstellung – gleiches Muster wie F-002/F-004/F-005. |
| 2026-12-13 | F-006: Detailseite bekommt Sektion „Dokumente“ mit Kennzahlen (Dokumente, offene Rechnungen, physische Originale) und Tabelle (Bezeichnung, Art, Ablage, Zuordnung); Original-Hinweis steht in der Ablage-Spalte; Anlegen über eigene Seite `dokumente/neu` | Ein Ablauf von Anfang bis Ende: Dokument ablegen und am Event im Blick behalten. |
| 2026-12-13 | F-006-Tests in `test/dokumente.test.ts` (Validierung, Original-Hinweis, offene Rechnungen, Sortierung) und `test/dokument-actions.test.ts` (Ablauf gegen echte DB) | `AGENTS.md`: für jede Business Rule mindestens ein Test; deckt BR1 ab. |
