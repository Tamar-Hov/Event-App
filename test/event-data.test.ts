import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");

before(async () => {
  dbFile = setupTestDatabase();
  // Erst nach dem Setzen von DATABASE_URL importieren: lib/prisma liest die
  // Verbindung beim Laden.
  data = await import("../lib/event-data.ts");
  events = await import("../lib/events.ts");
});

after(() => {
  cleanupTestDatabase(dbFile);
});

function validInput(overrides: Partial<import("../lib/events.ts").EventInput> = {}) {
  return {
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Stadt Musterstadt",
    bezeichnung: "Jahrestagung 2026",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "120",
    gesamtbudget: "25000",
    status: "Anfrage",
    ...overrides,
  };
}

test("Event anlegen und wieder lesen (voller Ablauf)", async () => {
  const parsed = events.validateEventInput(validInput());
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const eventNr = await data.createEvent(parsed.value);
  const event = await data.getEvent(eventNr);

  assert.ok(event);
  assert.equal(event?.bezeichnung, "Jahrestagung 2026");
  assert.equal(event?.status, "Anfrage");
  assert.equal(event?.kunde.name, "Stadt Musterstadt");
  assert.equal(event?.kunde.wiederkehrend, false);
  assert.equal(event?.gaestezahl, 120);
  assert.equal(event?.gesamtbudget, 25000);
});

test("neues Event erscheint in der Übersicht mit Kundennamen", async () => {
  const parsed = events.validateEventInput(
    validInput({ kundeName: "Übersicht GmbH", bezeichnung: "Sommerfest" }),
  );
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const eventNr = await data.createEvent(parsed.value);

  const list = await data.listEvents();
  const found = list.find((entry) => entry.eventNr === eventNr);
  assert.ok(found);
  assert.equal(found?.kundeName, "Übersicht GmbH");
  assert.equal(found?.bezeichnung, "Sommerfest");
});

test("vorhandenen Kunden wiederverwenden statt neu anlegen", async () => {
  const kunde = await data.createKunde({
    name: "Wiederverwendet AG",
    kontakt: "kontakt@example.de",
    wiederkehrend: true,
  });
  const before = await data.listKunden();

  const parsed = events.validateEventInput(
    validInput({ kundeNr: String(kunde.kundeNr), kundeName: "" }),
  );
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const eventNr = await data.createEvent(parsed.value);

  const event = await data.getEvent(eventNr);
  assert.equal(event?.kundeNr, kunde.kundeNr);

  const after = await data.listKunden();
  assert.equal(after.length, before.length, "kein neuer Kunde angelegt");
});

test("Event bearbeiten ändert Felder und Kunde", async () => {
  const created = events.validateEventInput(
    validInput({ kundeName: "Alt GmbH", bezeichnung: "Alt" }),
  );
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const eventNr = await data.createEvent(created.value);

  const updated = events.validateEventInput(
    validInput({
      kundeName: "Neu GmbH",
      bezeichnung: "Neu",
      gaestezahl: "250",
      gesamtbudget: "99000",
      status: "Bestaetigt",
    }),
  );
  assert.equal(updated.ok, true);
  if (!updated.ok) return;
  await data.updateEvent(eventNr, updated.value);

  const event = await data.getEvent(eventNr);
  assert.equal(event?.bezeichnung, "Neu");
  assert.equal(event?.kunde.name, "Neu GmbH");
  assert.equal(event?.gaestezahl, 250);
  assert.equal(event?.gesamtbudget, 99000);
  assert.equal(event?.status, "Bestaetigt");
});

test("Status eines Events ändern", async () => {
  const parsed = events.validateEventInput(validInput({ bezeichnung: "Status-Test" }));
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const eventNr = await data.createEvent(parsed.value);

  await data.updateEventStatus(eventNr, "Live");
  assert.equal((await data.getEvent(eventNr))?.status, "Live");

  await data.updateEventStatus(eventNr, "Abgeschlossen");
  assert.equal((await data.getEvent(eventNr))?.status, "Abgeschlossen");
});

test("getEvent liefert null für unbekannte Nummer", async () => {
  assert.equal(await data.getEvent(999999), null);
});
