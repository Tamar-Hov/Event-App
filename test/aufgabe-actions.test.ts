import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let actions: typeof import("../app/events/aufgabe-actions.ts");
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");

before(async () => {
  dbFile = setupTestDatabase();
  actions = await import("../app/events/aufgabe-actions.ts");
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

/** Datum als YYYY-MM-DD in lokaler Zeit (toISOString rechnet nach UTC). */
function ymd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

function validFields(overrides: Record<string, string> = {}): Record<string, string> {
  return {
    titel: "Location-Begehung",
    art: "Termin",
    faelligkeit: "2026-06-01",
    tageVorEvent: "",
    verantwortlichNr: "",
    verantwortlichName: "Sabine",
    verantwortlichRolle: "Inhaberin",
    status: "offen",
    ...overrides,
  };
}

async function makeEvent(): Promise<number> {
  const parsed = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Stadt Musterstadt",
    bezeichnung: "Jahrestagung 2026",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "120",
    gesamtbudget: "25000",
    status: "Anfrage",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Event ungültig");
  return data.createEvent(parsed.value);
}

test("createAufgabeAction: legt Aufgabe an und leitet zur Detailseite", async () => {
  const eventNr = await makeEvent();

  await assert.rejects(
    () =>
      actions.createAufgabeAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields()),
      ),
    (error: unknown) => {
      assert.match(
        String((error as Error).message),
        new RegExp(`NEXT_REDIRECT:/events/${eventNr}`),
      );
      return true;
    },
  );

  const list = await data.listAufgaben(eventNr);
  assert.equal(list.length, 1);
  assert.equal(list[0].titel, "Location-Begehung");
  assert.equal(list[0].art, "Termin");
  assert.equal(list[0].status, "offen");
  assert.equal(list[0].verantwortlichName, "Sabine");
  assert.equal(list[0].verantwortlichRolle, "Inhaberin");
});

test("createAufgabeAction: neue Person wird angelegt und wiederverwendet", async () => {
  const eventNr = await makeEvent();
  const before = (await data.listNutzer()).length;

  await assert.rejects(
    () =>
      actions.createAufgabeAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields()),
      ),
    /NEXT_REDIRECT/,
  );
  const after = (await data.listNutzer()).length;
  assert.equal(after, before + 1, "genau eine neue Person angelegt");

  const nutzer = await data.listNutzer();
  const vorhanden = nutzer.find((n) => n.name === "Sabine");
  assert.ok(vorhanden);

  await assert.rejects(
    () =>
      actions.createAufgabeAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(
          validFields({
            verantwortlichName: "",
            verantwortlichRolle: "",
            verantwortlichNr: String(vorhanden.nutzerNr),
          }),
        ),
      ),
    /NEXT_REDIRECT/,
  );
  assert.equal((await data.listNutzer()).length, after, "keine zweite Person");
});

test("BR5: X Tage vor Event wird auf der Detailseite aus dem Eventdatum berechnet", async () => {
  const eventNr = await makeEvent();

  await assert.rejects(
    () =>
      actions.createAufgabeAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields({ faelligkeit: "", tageVorEvent: "21" })),
      ),
    /NEXT_REDIRECT/,
  );

  const list = await data.listAufgaben(eventNr);
  assert.equal(list[0].tageVorEvent, 21);
  assert.ok(list[0].faelligkeit);
  assert.equal(ymd(list[0].faelligkeit as Date), "2026-05-25");
});

test("createAufgabeAction: ungueltige Eingabe gibt Feldfehler zurueck", async () => {
  const eventNr = await makeEvent();
  const result = await actions.createAufgabeAction(
    eventNr,
    { errors: {}, values: {} as never },
    formData(validFields({ titel: "", tageVorEvent: "-1" })),
  );
  assert.ok(result.errors.titel);
  assert.ok(result.errors.tageVorEvent);
  assert.equal(result.values.art, "Termin");
  assert.equal((await data.listAufgaben(eventNr)).length, 0);
});

test("updateAufgabeStatusAction: setzt Status nur bei gueltigem Wert", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createAufgabeAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields()),
      ),
    /NEXT_REDIRECT/,
  );
  const aufgabe = (await data.listAufgaben(eventNr))[0];

  await actions.updateAufgabeStatusAction(
    eventNr,
    aufgabe.aufgabeNr,
    {},
    formData({ status: "erledigt", statusBestaetigt: "on" }),
  );
  assert.equal((await data.listAufgaben(eventNr))[0].status, "erledigt");

  await actions.updateAufgabeStatusAction(
    eventNr,
    aufgabe.aufgabeNr,
    {},
    formData({ status: "Unfug" }),
  );
  assert.equal(
    (await data.listAufgaben(eventNr))[0].status,
    "erledigt",
    "ungültiger Status wird ignoriert",
  );
});

test("updateAufgabeStatusAction: Rückschritt wird abgelehnt", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createAufgabeAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields({ status: "erledigt" })),
      ),
    /NEXT_REDIRECT/,
  );
  const aufgabe = (await data.listAufgaben(eventNr))[0];
  assert.equal(aufgabe.status, "erledigt");

  const result = await actions.updateAufgabeStatusAction(
    eventNr,
    aufgabe.aufgabeNr,
    {},
    formData({ status: "offen", statusBestaetigt: "on" }),
  );
  assert.ok(result.fehler, "Rückschritt wird mit Fehler abgelehnt");
  assert.equal((await data.listAufgaben(eventNr))[0].status, "erledigt");
});

test("updateAufgabeStatusAction: ohne Bestätigung keine Änderung", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createAufgabeAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields()),
      ),
    /NEXT_REDIRECT/,
  );
  const aufgabe = (await data.listAufgaben(eventNr))[0];

  const result = await actions.updateAufgabeStatusAction(
    eventNr,
    aufgabe.aufgabeNr,
    {},
    formData({ status: "erledigt" }),
  );
  assert.ok(result.fehler, "ohne Bestätigung wird abgelehnt");
  assert.equal((await data.listAufgaben(eventNr))[0].status, "offen");
});
