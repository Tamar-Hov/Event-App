import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let actions: typeof import("../app/events/buchung-actions.ts");
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");

before(async () => {
  dbFile = setupTestDatabase();
  actions = await import("../app/events/buchung-actions.ts");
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
    dienstleisterNr: "",
    dienstleisterName: "Catering Meyer",
    dienstleisterKontakt: "info@meyer.de",
    gewerk: "Catering",
    vereinbarteLeistung: "Buffet für 120 Gäste",
    vereinbarteMenge: "1 Buffet",
    preis: "4500",
    status: "angefragt",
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

async function makeEventMitBudget(gesamtbudget: string): Promise<number> {
  const parsed = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Stadt Musterstadt",
    bezeichnung: "Kleines Event",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "20",
    gesamtbudget,
    status: "Anfrage",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Event ungültig");
  return data.createEvent(parsed.value);
}

test("createBuchungAction: legt Buchung an und leitet zur Detailseite", async () => {
  const eventNr = await makeEvent();

  await assert.rejects(
    () =>
      actions.createBuchungAction(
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

  const list = await data.listBuchungen(eventNr);
  assert.equal(list.length, 1);
  assert.equal(list[0].dienstleisterName, "Catering Meyer");
  assert.equal(list[0].gewerk, "Catering");
  assert.equal(list[0].preis, 4500);
  assert.equal(list[0].status, "angefragt");
});

test("createBuchungAction: ungültige Eingabe gibt Feldfehler zurück", async () => {
  const eventNr = await makeEvent();
  const result = await actions.createBuchungAction(
    eventNr,
    { errors: {}, values: {} as never },
    formData(validFields({ gewerk: "", vereinbarteLeistung: "", preis: "-3" })),
  );
  assert.ok(result.errors.gewerk);
  assert.ok(result.errors.vereinbarteLeistung);
  assert.ok(result.errors.preis);
  assert.equal(result.values.dienstleisterName, "Catering Meyer");
});

test("createBuchungAction: vorhandener Dienstleister wird wiederverwendet", async () => {
  const eventNr = await makeEvent();
  const dl = await data.createDienstleister({
    name: "Fotostudio Licht",
    kontakt: null,
  });
  const before = (await data.listDienstleister()).length;

  await assert.rejects(
    () =>
      actions.createBuchungAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(
          validFields({
            dienstleisterNr: String(dl.dienstleisterNr),
            dienstleisterName: "",
            gewerk: "Fotograf",
          }),
        ),
      ),
    /NEXT_REDIRECT/,
  );

  const after = (await data.listDienstleister()).length;
  assert.equal(after, before, "kein neuer Dienstleister angelegt");
  const list = await data.listBuchungen(eventNr);
  assert.equal(list[0].dienstleisterName, "Fotostudio Licht");
});

test("updateBuchungStatusAction: setzt Status nur bei gültigem Wert", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createBuchungAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields()),
      ),
    /NEXT_REDIRECT/,
  );
  const buchung = (await data.listBuchungen(eventNr))[0];

  await actions.updateBuchungStatusAction(
    eventNr,
    buchung.buchungNr,
    {},
    formData({
      status: "schriftlichBestaetigt",
      bestaetigt: "1",
      statusBestaetigt: "on",
    }),
  );
  assert.equal(
    (await data.listBuchungen(eventNr))[0].status,
    "schriftlichBestaetigt",
  );

  await actions.updateBuchungStatusAction(
    eventNr,
    buchung.buchungNr,
    {},
    formData({ status: "Unfug" }),
  );
  assert.equal(
    (await data.listBuchungen(eventNr))[0].status,
    "schriftlichBestaetigt",
    "ungültiger Status wird ignoriert",
  );
});

test("BR3: Buchung bei gesperrtem Budget (100 %) wird abgelehnt", async () => {
  const eventNr = await makeEventMitBudget("1000");

  await assert.rejects(
    () =>
      actions.createBuchungAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields({ preis: "1000" })),
      ),
    /NEXT_REDIRECT/,
  );

  const result = await actions.createBuchungAction(
    eventNr,
    { errors: {}, values: {} as never },
    formData(validFields({ preis: "50" })),
  );
  assert.ok(result.message, "Sperrhinweis wird zurückgegeben");
  assert.equal((await data.listBuchungen(eventNr)).length, 1);
});

test("BR3: nach Freigabe der Inhaberin ist die Buchung wieder erlaubt", async () => {
  const eventNr = await makeEventMitBudget("1000");
  await assert.rejects(
    () =>
      actions.createBuchungAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields({ preis: "1000" })),
      ),
    /NEXT_REDIRECT/,
  );

  await actions.setBudgetFreigabeAction(eventNr, formData({ freigabe: "1" }));

  await assert.rejects(
    () =>
      actions.createBuchungAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields({ preis: "50" })),
      ),
    /NEXT_REDIRECT/,
  );
  assert.equal((await data.listBuchungen(eventNr)).length, 2);
});

test("BR3: Zusatzleistung ueber 500 € ohne Kundenzustimmung wird abgelehnt", async () => {
  const eventNr = await makeEvent();

  const result = await actions.createBuchungAction(
    eventNr,
    { errors: {}, values: {} as never },
    formData(
      validFields({
        preis: "600",
        istZusatzleistung: "on",
        kundenFreigabe: "",
      }),
    ),
  );
  assert.ok(result.errors.kundenFreigabe, "Feldfehler zur Kundenzustimmung");
  assert.equal((await data.listBuchungen(eventNr)).length, 0);
});

test("BR3: Zusatzleistung ueber 500 € mit Kundenzustimmung wird gespeichert", async () => {
  const eventNr = await makeEvent();

  await assert.rejects(
    () =>
      actions.createBuchungAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(
          validFields({
            preis: "600",
            istZusatzleistung: "on",
            kundenFreigabe: "on",
          }),
        ),
      ),
    /NEXT_REDIRECT/,
  );

  const list = await data.listBuchungen(eventNr);
  assert.equal(list.length, 1);
  assert.equal(list[0].istZusatzleistung, true);
  assert.equal(list[0].kundenFreigabe, true);
});

test("updateBuchungStatusAction: Rückschritt wird abgelehnt", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createBuchungAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields({ status: "geleistet" })),
      ),
    /NEXT_REDIRECT/,
  );
  const buchung = (await data.listBuchungen(eventNr))[0];
  assert.equal(buchung.status, "geleistet");

  const result = await actions.updateBuchungStatusAction(
    eventNr,
    buchung.buchungNr,
    {},
    formData({ status: "zugesagt", statusBestaetigt: "on" }),
  );
  assert.ok(result.fehler, "Rückschritt wird mit Fehler abgelehnt");
  assert.equal((await data.listBuchungen(eventNr))[0].status, "geleistet");
});

test("updateBuchungStatusAction: ohne Bestätigung keine Änderung", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createBuchungAction(
        eventNr,
        { errors: {}, values: {} as never },
        formData(validFields()),
      ),
    /NEXT_REDIRECT/,
  );
  const buchung = (await data.listBuchungen(eventNr))[0];

  const result = await actions.updateBuchungStatusAction(
    eventNr,
    buchung.buchungNr,
    {},
    formData({ status: "zugesagt" }),
  );
  assert.ok(result.fehler, "ohne Bestätigung wird abgelehnt");
  assert.equal((await data.listBuchungen(eventNr))[0].status, "angefragt");
});
