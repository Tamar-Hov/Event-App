import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let actions: typeof import("../app/events/actions.ts");
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");

before(async () => {
  dbFile = setupTestDatabase();
  actions = await import("../app/events/actions.ts");
  data = await import("../lib/event-data.ts");
  events = await import("../lib/events.ts");
});

after(() => {
  cleanupTestDatabase(dbFile);
});

function formData(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  return fd;
}

function validFields(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    kundeNr: "",
    kundeName: "Stadt Musterstadt",
    kundeKontakt: "events@musterstadt.de",
    bezeichnung: "Jahrestagung 2026",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "120",
    gesamtbudget: "25000",
    status: "Anfrage",
    ...overrides,
  };
}

function emptyState() {
  return { errors: {}, values: events.EMPTY_EVENT_INPUT };
}

test("createEventAction: gültige Eingabe legt an und leitet zur Detailseite", async () => {
  await assert.rejects(
    () => actions.createEventAction(emptyState(), formData(validFields())),
    (error: unknown) => {
      assert.match(String((error as Error).message), /NEXT_REDIRECT:\/events\/\d+/);
      return true;
    },
  );

  const list = await data.listEvents();
  const created = list.find((entry) => entry.bezeichnung === "Jahrestagung 2026");
  assert.ok(created, "Event wurde angelegt");
  assert.equal(created?.kundeName, "Stadt Musterstadt");
});

test("createEventAction: fehlende Pflichtfelder geben Fehler am Feld zurück", async () => {
  const result = await actions.createEventAction(
    emptyState(),
    formData(validFields({ kundeName: "", bezeichnung: "", eventdatum: "" })),
  );
  assert.equal(result.message, undefined);
  assert.ok(result.errors.kundeName);
  assert.ok(result.errors.bezeichnung);
  assert.ok(result.errors.eventdatum);
  assert.equal(result.values.kundeName, "");
});

test("createEventAction: behält Eingaben bei Fehlern", async () => {
  const result = await actions.createEventAction(
    emptyState(),
    formData(validFields({ eventtyp: "", gaestezahl: "viele" })),
  );
  assert.ok(result.errors.eventtyp);
  assert.ok(result.errors.gaestezahl);
  assert.equal(result.values.bezeichnung, "Jahrestagung 2026");
  assert.equal(result.values.gaestezahl, "viele");
});

test("updateEventAction: Änderungen werden gespeichert und Umleitung gesetzt", async () => {
  const created = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Vorher GmbH",
    bezeichnung: "Vorher",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "10",
    gesamtbudget: "1000",
    status: "Anfrage",
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const eventNr = await data.createEvent(created.value);

  await assert.rejects(
    () =>
      actions.updateEventAction(
        eventNr,
        emptyState(),
        formData(
          validFields({
            kundeName: "Nachher GmbH",
            bezeichnung: "Nachher",
            status: "Bestaetigt",
            statusBestaetigt: "on",
          }),
        ),
      ),
    (error: unknown) => {
      assert.match(
        String((error as Error).message),
        new RegExp(`NEXT_REDIRECT:/events/${eventNr}`),
      );
      return true;
    },
  );

  const event = await data.getEvent(eventNr);
  assert.equal(event?.bezeichnung, "Nachher");
  assert.equal(event?.kunde.name, "Nachher GmbH");
  assert.equal(event?.status, "Bestaetigt");
});

test("updateEventAction: ungültige Eingabe gibt Feldfehler zurück", async () => {
  const result = await actions.updateEventAction(
    1,
    emptyState(),
    formData(validFields({ gesamtbudget: "-5", status: "Quatsch" })),
  );
  assert.ok(result.errors.gesamtbudget);
  assert.ok(result.errors.status);
});

async function makeEventMitStatus(status: string): Promise<number> {
  const created = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Status GmbH",
    bezeichnung: "Statuswechsel",
    eventtyp: "Hochzeit",
    eventdatum: "2026-09-01",
    gaestezahl: "80",
    gesamtbudget: "12000",
    status,
  });
  assert.equal(created.ok, true);
  if (!created.ok) throw new Error("Event ungültig");
  return data.createEvent(created.value);
}

test("updateEventAction: Statusänderung ohne Bestätigung wird abgelehnt", async () => {
  const eventNr = await makeEventMitStatus("Anfrage");

  const result = await actions.updateEventAction(
    eventNr,
    emptyState(),
    formData(validFields({ status: "Planung" })),
  );
  assert.ok(result.message, "ohne Bestätigung kommt ein Hinweis");
  assert.equal((await data.getEvent(eventNr))?.status, "Anfrage");
});

test("updateEventAction: Status-Rückschritt wird abgelehnt", async () => {
  const eventNr = await makeEventMitStatus("Live");

  const result = await actions.updateEventAction(
    eventNr,
    emptyState(),
    formData(validFields({ status: "Planung", statusBestaetigt: "on" })),
  );
  assert.ok(result.message, "Rückschritt kommt mit Hinweis");
  assert.equal((await data.getEvent(eventNr))?.status, "Live");
});

test("updateEventAction: bestätigter Vorwärts-Schritt wird gespeichert", async () => {
  const eventNr = await makeEventMitStatus("Anfrage");

  await assert.rejects(
    () =>
      actions.updateEventAction(
        eventNr,
        emptyState(),
        formData(validFields({ status: "Planung", statusBestaetigt: "on" })),
      ),
    /NEXT_REDIRECT/,
  );
  assert.equal((await data.getEvent(eventNr))?.status, "Planung");
});

test("createEventAction: vorhandener Kunde wird verknüpft", async () => {
  const kunde = await data.createKunde({
    name: "Bestandskunde AG",
    kontakt: null,
    wiederkehrend: true,
  });

  await assert.rejects(
    () =>
      actions.createEventAction(
        emptyState(),
        formData(validFields({ kundeNr: String(kunde.kundeNr), kundeName: "", bezeichnung: "Für Bestandskunde" })),
      ),
    /NEXT_REDIRECT/,
  );

  const list = await data.listEvents();
  const created = list.find((entry) => entry.bezeichnung === "Für Bestandskunde");
  assert.equal(created?.kundeName, "Bestandskunde AG");
  assert.equal(created?.kundeWiederkehrend, true);
});

test("updateEventStatusAction: Vorwärts-Schritt mit Bestätigung wird gespeichert", async () => {
  const eventNr = await makeEventMitStatus("Anfrage");
  const result = await actions.updateEventStatusAction(
    eventNr,
    {},
    formData({ status: "Planung", statusBestaetigt: "on" }),
  );
  assert.equal(result.fehler, undefined);
  assert.equal((await data.getEvent(eventNr))?.status, "Planung");
});

test("updateEventStatusAction: ohne Bestätigung keine Änderung", async () => {
  const eventNr = await makeEventMitStatus("Anfrage");
  const result = await actions.updateEventStatusAction(
    eventNr,
    {},
    formData({ status: "Planung" }),
  );
  assert.ok(result.fehler, "ohne Bestätigung wird abgelehnt");
  assert.equal((await data.getEvent(eventNr))?.status, "Anfrage");
});

test("updateEventStatusAction: Rückschritt wird abgelehnt", async () => {
  const eventNr = await makeEventMitStatus("Live");
  const result = await actions.updateEventStatusAction(
    eventNr,
    {},
    formData({ status: "Planung", statusBestaetigt: "on" }),
  );
  assert.ok(result.fehler, "Rückschritt wird abgelehnt");
  assert.equal((await data.getEvent(eventNr))?.status, "Live");
});
