import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_EVENT_INPUT,
  validateEventInput,
  isRunning,
  sortForOverview,
  erlaubteFolgestatus,
  istStatusRueckschritt,
  type EventInput,
  type Eventstatus,
} from "../lib/events.ts";

function input(overrides: Partial<EventInput> = {}): EventInput {
  return {
    ...EMPTY_EVENT_INPUT,
    kundeName: "Stadt Musterstadt",
    bezeichnung: "Jahrestagung",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "120",
    gesamtbudget: "25000",
    status: "Anfrage",
    ...overrides,
  };
}

test("gültige Eingabe wird geparst und trimmt Felder", () => {
  const result = validateEventInput(
    input({ kundeName: "  Stadt Musterstadt  ", kundeKontakt: "  a@b.de " }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.kundeName, "Stadt Musterstadt");
  assert.equal(result.value.kundeKontakt, "a@b.de");
  assert.equal(result.value.kundeNr, null);
  assert.equal(result.value.eventtyp, "Tagung");
  assert.equal(result.value.gaestezahl, 120);
  assert.equal(result.value.gesamtbudget, 25000);
  assert.equal(result.value.eventdatum.getFullYear(), 2026);
  assert.equal(result.value.eventdatum.getMonth(), 5);
  assert.equal(result.value.eventdatum.getDate(), 15);
});

test("vorhandener Kunde wird als Nummer übernommen", () => {
  const result = validateEventInput(
    input({ kundeNr: "7", kundeName: "", kundeKontakt: "" }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.kundeNr, 7);
});

test("ungültige Kundennummer wird abgelehnt", () => {
  const result = validateEventInput(input({ kundeNr: "abc", kundeName: "" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.kundeNr);
});

test("ohne Kunde und ohne Auswahl kommt ein Fehler", () => {
  const result = validateEventInput(input({ kundeNr: "", kundeName: "" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.kundeName);
});

test("leerer Kontakt wird zu null", () => {
  const result = validateEventInput(input({ kundeKontakt: "   " }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.kundeKontakt, null);
});

test("fehlende Bezeichnung wird gemeldet", () => {
  const result = validateEventInput(input({ bezeichnung: "" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.bezeichnung);
});

test("unbekannter Eventtyp wird abgelehnt", () => {
  const result = validateEventInput(input({ eventtyp: "Geburtstag" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.eventtyp);
});

test("unbekannter Status wird abgelehnt", () => {
  const result = validateEventInput(input({ status: "Archiviert" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.status);
});

test("ungültiges Datum wird abgelehnt", () => {
  const result = validateEventInput(input({ eventdatum: "2026-13-40" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.eventdatum);
});

test("fehlendes Datum wird abgelehnt", () => {
  const result = validateEventInput(input({ eventdatum: "" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.eventdatum);
});

test("Gästezahl muss eine ganze Zahl ab 0 sein", () => {
  for (const value of ["-1", "2.5", "abc", ""]) {
    const result = validateEventInput(input({ gaestezahl: value }));
    assert.equal(result.ok, false, `erwartet Fehler für ${value}`);
    if (result.ok) continue;
    assert.ok(result.errors.gaestezahl, `Gästezahl-Fehler für ${value}`);
  }
});

test("Budget darf nicht negativ sein, 0 ist erlaubt", () => {
  const negative = validateEventInput(input({ gesamtbudget: "-5" }));
  assert.equal(negative.ok, false);
  const zero = validateEventInput(input({ gesamtbudget: "0" }));
  assert.equal(zero.ok, true);
});

test("deutsches Komma im Budget wird akzeptiert", () => {
  const result = validateEventInput(input({ gesamtbudget: "2500,50" }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.gesamtbudget, 2500.5);
});

test("nur Abgeschlossen gilt als nicht laufend", () => {
  const statuses: Eventstatus[] = [
    "Anfrage",
    "Planung",
    "Bestaetigt",
    "Live",
    "Abgeschlossen",
  ];
  for (const status of statuses) {
    assert.equal(isRunning(status), status !== "Abgeschlossen");
  }
});

test("Übersicht: laufende zuerst, dann nach Datum", () => {
  const events = [
    { eventNr: 1, status: "Abgeschlossen" as Eventstatus, eventdatum: new Date("2026-01-01") },
    { eventNr: 2, status: "Planung" as Eventstatus, eventdatum: new Date("2026-08-01") },
    { eventNr: 3, status: "Anfrage" as Eventstatus, eventdatum: new Date("2026-03-01") },
    { eventNr: 4, status: "Abgeschlossen" as Eventstatus, eventdatum: new Date("2025-12-01") },
  ];
  const sorted = sortForOverview(events);
  assert.deepEqual(
    sorted.map((e) => e.eventNr),
    [3, 2, 4, 1],
  );
});

test("sortForOverview verändert das Original nicht", () => {
  const events = [
    { eventNr: 1, status: "Live" as Eventstatus, eventdatum: new Date("2026-05-01") },
    { eventNr: 2, status: "Anfrage" as Eventstatus, eventdatum: new Date("2026-02-01") },
  ];
  const sorted = sortForOverview(events);
  assert.notEqual(sorted, events);
  assert.equal(events[0].eventNr, 1);
});

test("Status nur vorwärts: erlaubteFolgestatus", () => {
  assert.deepEqual(erlaubteFolgestatus("Anfrage"), [
    "Anfrage",
    "Planung",
    "Bestaetigt",
    "Live",
    "Abgeschlossen",
  ]);
  assert.deepEqual(erlaubteFolgestatus("Bestaetigt"), [
    "Bestaetigt",
    "Live",
    "Abgeschlossen",
  ]);
  assert.deepEqual(erlaubteFolgestatus("Abgeschlossen"), ["Abgeschlossen"]);
});

test("Status nur vorwärts: istStatusRueckschritt", () => {
  assert.equal(istStatusRueckschritt("Planung", "Anfrage"), true);
  assert.equal(istStatusRueckschritt("Anfrage", "Planung"), false);
  assert.equal(istStatusRueckschritt("Planung", "Planung"), false);
});
