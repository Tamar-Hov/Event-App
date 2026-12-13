# docs/backlog.md · Kleist Events

Abgeleitet aus `SPEC.md`. Ein Feature ist ein Ablauf, den eine Person in der App von Anfang bis Ende durchspielen kann. Datenmodell, Oberfläche, Regeln und Tests gehören jeweils ins Feature.

Regeln (aus `AGENTS.md`): 8–15 Features, Phase 1 höchstens 5. Keine eigenen Features für Datenmodell, einzelne Entitäten oder Felder, Rollen und Rechte, Layout, Design oder Projekt-Setup – das entsteht im ersten Feature, das es braucht.

## Phase 1

| ID | Name | Phase | Status | BR / Entitäten |
|---|---|---|---|---|
| F-001 | Event anlegen und in der Übersicht pflegen | 1 | fertig | — · Event, Kunde |
| F-002 | Dienstleister für ein Event buchen | 1 | fertig | BR2 · Dienstleister, Buchung, Event |
| F-003 | Budget je Event überwachen | 1 | fertig | BR3 · Event, Buchung |
| F-004 | Aufgaben und Termine je Event planen | 1 | fertig | BR5 · Aufgabe, Nutzer, Event |
| F-005 | Anzahlung und Restzahlungen je Event abwickeln | 1 | fertig | BR1 · Zahlung, Event, Buchung |

## Phase 2

| ID | Name | Phase | Status | BR / Entitäten |
|---|---|---|---|---|
| F-006 | Verträge und Rechnungen am Event verwalten | 2 | fertig | BR1 · Dokument, Event, Buchung |
| F-007 | Dienstleister-Stammdaten pflegen | 2 | fertig | BR4 · Dienstleister |
| F-008 | Kunden-Stammdaten pflegen und in Events übernehmen | 2 | fertig | — · Kunde, Event |
| F-009 | Datum eines Events ändern | 2 | fertig | BR5 · Event, Aufgabe, Zahlung |
| F-010 | Event stornieren oder verschieben | 2 | offen | BR4 · Event, Zahlung, Buchung, Dienstleister |

## Phase 3

| ID | Name | Phase | Status | BR / Entitäten |
|---|---|---|---|---|
| F-011 | Am Eventtag lesend zugreifen (ohne Netz) | 3 | offen | — · Event, Dienstleister, Aufgabe, Dokument |
| F-012 | Event-Vorlagen für Stammkunden anwenden | 3 | offen | — · Event, Dienstleister, Aufgabe, Kunde |
| F-013 | Altdaten aus dem bisherigen System übernehmen | 3 | offen | — · Kunde, Dienstleister, Event |

## Was die Features abdecken

- **F-001** – Kunde wählen, Event mit Typ, Datum, Gästezahl und Budget anlegen, Status setzen; Übersicht aller laufenden Events mit Status, Datum und Kunde (Priorität 1).
- **F-002** – Dienstleister je Event von „angefragt“ über „zugesagt“, „schriftlich bestätigt“, „geleistet“ bis „bezahlt“ führen; wesentliche Dienstleister schriftlich bestätigt spätestens 21 Tage vor dem Event (Priorität 2).
- **F-003** – Budget je Event: geplant, verplant, ausgegeben, offen; Warnung ab 85 %, Sperre ab 100 % bis Freigabe der Inhaberin; Zusatzleistungen bis 500 € pro Event entscheidet sie selbst, darüber Zustimmung des Kunden (Priorität 3).
- **F-004** – Aufgaben und Termine mit Fälligkeit, Verantwortlichem und Status; Termine wie Begehung, Briefing, Eventtag; hier entsteht `Nutzer` samt `rolle` (Priorität 4).
- **F-005** – Anzahlung 30 % nach Bestätigung, Restzahlung 14 Tage vor dem Event, interne Terminreservierung vor der Anzahlung; offene Zahlungen im Blick (Priorität 5).
- **F-006** – Verträge, Angebote, Bestätigungen und Rechnungen am Event ablegen (digital/physisch), Hinweis auf physische Originale, offene Rechnungen (Priorität 5).
- **F-007** – Kontakt, Gewerke, Bewertung, Notizen, Zahlungs- und Stornobedingungen je Dienstleister; Gewerke als offenes Vokabular (Standard plus eigene ergänzbar), eigene auch beim Buchen wählbar (Priorität 6).
- **F-008** – Kunden mit Name, Kontakt und „wiederkehrend“; vor Übernahme in ein neues Event Kontakt, Preise und Verfügbarkeit prüfen (Priorität 6).
- **F-009** – Datum ändern: nur rechnerische Fristen (Restzahlung, Cutoff, „X Tage vor Event“) automatisch anpassen, alles andere als Hinweis, keine Nachricht nach außen, Inhaberin kontaktiert die Dienstleister.
- **F-010** – Storno und Verschiebung: Anzahlung wird nie erstattet, bis 3 Monate vorher meist ohne Gebühren, unter 3 Wochen gelten die Stornobedingungen der Dienstleister und werden weitergereicht.
- **F-011** – Lesender Zugriff ohne Netz am Eventtag; Zugriff je Rolle, z. B. sieht die Helferin nur ihre Bereiche (Priorität 7 und 8).
- **F-012** – Event-Vorlagen für Stammkunden mit vorausgewählten Standarddienstleistern und Basis-Aufgabenliste (Priorität 9, noch offen).
- **F-013** – Altdaten aus dem bisherigen System übernehmen (Priorität 9, noch offen).

## Hinweise

- **Rollen und Rechte** (Priorität 7) bekommen kein eigenes Feature, sondern entstehen in F-004 (`Nutzer`, `rolle`). Die Durchsetzung je Rolle gehört in den lesenden Zugriff (F-011); in Phase 1 wird `rolle` nur gepflegt, noch nicht durchgesetzt.
- Offene Punkte aus `SPEC.md`, die einzelne Features betreffen: Stornofristen zwischen 3 Monaten und 3 Wochen (F-010), Zugriff des Mannes auf Dienstleister-Infos im Notfall (F-011).
- Geklärt: 500-€-Grenze gilt summiert pro Event (F-003, siehe `docs/decisions.md`).

## Nachträgliche Anpassungen (2026-12-13)

Die Features F-001, F-002, F-003, F-004 und F-005 bleiben **fertig**; folgende Regeln kamen hinzu:

- **F-003** – Der Zusatzleistungs-Block im Buchungsformular erscheint nur noch bei verbrauchtem Budget (100 %, Status „Sperre“), dann mit der Frage „Möchten Sie Zusatzleistungen hinzufügen?“.
- **F-005 → F-001** – Ist die eingehende Anzahlung bezahlt, wandert ein Event von „Anfrage“ automatisch auf „Planung“ (nur vorwärts).
- **F-001 / F-002** – Event- und Dienstleisterstatus sind nur vorwärts wählbar und nur mit dem Pflicht-Häkchen „Sind Sie sicher, dass Sie den Status ändern wollen? Diese Aktion ist nicht rückgängig zu machen.“; die Knopfreihe „Status schnell ändern“ entfällt.
- **F-004** – Aufgabenstatus nur vorwärts (offen → erledigt) und nur mit demselben Pflicht-Häkchen.
- **F-005** – Zahlungsstatus nur vorwärts (offen → bezahlt) und nur mit demselben Pflicht-Häkchen; der Knopf „Wieder auf offen“ entfällt.
- **F-001** – Statuswechsel liegt jetzt oben auf der Event-Seite (Karte „Status“ bei den Eckdaten); Kunde- und Status-Feld entfallen im unteren Bearbeiten-Formular (beim Anlegen bleiben sie).
- **F-007 / F-002** – Gewerke sind ein offenes Vokabular: Die 9 Standard-Gewerke bleiben Vorschläge, im Dienstleister-Formular lassen sich eigene Gewerke ergänzen; sie sind danach auch im Gewerk-Dropdown beim Buchen wählbar (`lib/gewerke.ts`, `listGewerke()`).
