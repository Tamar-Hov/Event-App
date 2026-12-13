import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let actions: typeof import("../app/events/zahlung-actions.ts");
let buchungActions: typeof import("../app/events/buchung-actions.ts");
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");
let buchungen: typeof import("../lib/buchungen.ts");

before(async () => {
  dbFile = setupTestDatabase();
  actions = await import("../app/events/zahlung-actions.ts");
  buchungActions = await import("../app/events/buchung-actions.ts");
  data = await import("../lib/event-data.ts");
  events = await import("../lib/events.ts");
  buchungen = await import("../lib/buchungen.ts");
});

after(() => {
  cleanupTestDatabase(dbFile);
});

function formData(fields: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  return fd;
}

async function makeEvent(gesamtbudget = "25000"): Promise<number> {
  const parsed = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Stadt Musterstadt",
    bezeichnung: "Jahrestagung 2026",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "120",
    gesamtbudget,
    status: "Bestaetigt",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Event ungültig");
  return data.createEvent(parsed.value);
}

async function makeBuchung(eventNr: number, preis = "4000"): Promise<number> {
  const parsed = buchungen.validateBuchungInput({
    dienstleisterNr: "",
    dienstleisterName: "Catering Meyer",
    dienstleisterKontakt: "",
    gewerk: "Catering",
    vereinbarteLeistung: "Buffet",
    vereinbarteMenge: "",
    preis,
    status: "angefragt",
    istZusatzleistung: false,
    kundenFreigabe: false,
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Buchung ungültig");
  return data.createBuchung(eventNr, parsed.value);
}

function zahlungForm(overrides: Record<string, string> = {}): FormData {
  return formData({
    richtung: "eingehend",
    zahlungsart: "Anzahlung",
    betrag: "7500",
    faelligkeit: "",
    status: "offen",
    buchungNr: "",
    ...overrides,
  });
}

test("createZahlungAction: legt Zahlung an und leitet zur Detailseite", async () => {
  const eventNr = await makeEvent();

  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({ faelligkeit: "2026-06-01" }),
      ),
    new RegExp(`NEXT_REDIRECT:/events/${eventNr}\\?zahlung=1`),
  );

  const list = await data.listZahlungen(eventNr);
  assert.equal(list.length, 1);
  assert.equal(list[0].betrag, 7500);
  assert.equal(list[0].zahlungsart, "Anzahlung");
  assert.equal(list[0].richtung, "eingehend");
});

test("updateZahlungStatusAction: markiert als bezahlt und setzt bezahltAm", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm(),
      ),
    /NEXT_REDIRECT/,
  );
  const zahlung = (await data.listZahlungen(eventNr))[0];

  await actions.updateZahlungStatusAction(
    eventNr,
    zahlung.zahlungNr,
    {},
    formData({ status: "bezahlt", statusBestaetigt: "on" }),
  );
  const bezahlt = (await data.listZahlungen(eventNr))[0];
  assert.equal(bezahlt.status, "bezahlt");
  assert.ok(bezahlt.bezahltAm);
  assert.equal(await data.istAnzahlungBezahlt(eventNr), true);

  // Ein Rückschritt ist nicht mehr möglich.
  const rueckschritt = await actions.updateZahlungStatusAction(
    eventNr,
    zahlung.zahlungNr,
    {},
    formData({ status: "offen", statusBestaetigt: "on" }),
  );
  assert.ok(rueckschritt.fehler, "Rückschritt wird abgelehnt");
  assert.equal((await data.listZahlungen(eventNr))[0].status, "bezahlt");
});

test("BR1: Buchungsstatus ab 'zugesagt' warnt ohne bezahlte Anzahlung", async () => {
  const eventNr = await makeEvent();
  const buchungNr = await makeBuchung(eventNr);

  const result = await buchungActions.updateBuchungStatusAction(
    eventNr,
    buchungNr,
    {},
    formData({ status: "zugesagt", statusBestaetigt: "on" }),
  );
  assert.ok(result.warnung, "Warnung wird zurückgegeben");
  assert.equal(result.zielStatus, "zugesagt");
  assert.equal(
    (await data.listBuchungen(eventNr))[0].status,
    "angefragt",
    "ohne Bestätigung bleibt der Status unverändert",
  );

  const bestaetigt = await buchungActions.updateBuchungStatusAction(
    eventNr,
    buchungNr,
    {},
    formData({ status: "zugesagt", bestaetigt: "1", statusBestaetigt: "on" }),
  );
  assert.equal(bestaetigt.warnung, undefined);
  assert.equal((await data.listBuchungen(eventNr))[0].status, "zugesagt");
});

test("BR1: 'angefragt' wechselt ohne Anzahlung ohne Warnung", async () => {
  const eventNr = await makeEvent();
  const buchungNr = await makeBuchung(eventNr);
  const result = await buchungActions.updateBuchungStatusAction(
    eventNr,
    buchungNr,
    {},
    formData({ status: "angefragt" }),
  );
  assert.equal(result.warnung, undefined);
});

test("BR1: mit bezahlter Anzahlung keine Warnung beim Wechsel", async () => {
  const eventNr = await makeEvent();
  const buchungNr = await makeBuchung(eventNr);
  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({ status: "bezahlt" }),
      ),
    /NEXT_REDIRECT/,
  );

  const result = await buchungActions.updateBuchungStatusAction(
    eventNr,
    buchungNr,
    {},
    formData({ status: "schriftlichBestaetigt", statusBestaetigt: "on" }),
  );
  assert.equal(result.warnung, undefined);
  assert.equal(
    (await data.listBuchungen(eventNr))[0].status,
    "schriftlichBestaetigt",
  );
});

test("Eine Wahrheit: ausgehende Zahlung bezahlt setzt Buchung auf bezahlt", async () => {
  const eventNr = await makeEvent();
  const buchungNr = await makeBuchung(eventNr);

  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({
          richtung: "ausgehend",
          zahlungsart: "Dienstleisterrechnung",
          betrag: "4000",
          status: "bezahlt",
          buchungNr: String(buchungNr),
        }),
      ),
    /NEXT_REDIRECT/,
  );

  assert.equal(
    (await data.listBuchungen(eventNr))[0].status,
    "bezahlt",
    "Buchung wird automatisch bezahlt",
  );
});

test("Eine Wahrheit: neue offene Zahlung setzt Buchung auf geleistet zurueck", async () => {
  const eventNr = await makeEvent();
  const buchungNr = await makeBuchung(eventNr);

  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({
          richtung: "ausgehend",
          zahlungsart: "Dienstleisterrechnung",
          betrag: "4000",
          status: "bezahlt",
          buchungNr: String(buchungNr),
        }),
      ),
    /NEXT_REDIRECT/,
  );
  assert.equal((await data.listBuchungen(eventNr))[0].status, "bezahlt");

  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({
          richtung: "ausgehend",
          zahlungsart: "Dienstleisterrechnung",
          betrag: "500",
          status: "offen",
          buchungNr: String(buchungNr),
        }),
      ),
    /NEXT_REDIRECT/,
  );
  assert.equal(
    (await data.listBuchungen(eventNr))[0].status,
    "geleistet",
    "offene Zahlung nimmt den bezahlt-Status zurück",
  );
});

test("Eine Wahrheit: bezahlte Zahlung kann nicht zurückgesetzt werden", async () => {
  const eventNr = await makeEvent();
  const buchungNr = await makeBuchung(eventNr);

  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({
          richtung: "ausgehend",
          zahlungsart: "Dienstleisterrechnung",
          betrag: "4000",
          status: "bezahlt",
          buchungNr: String(buchungNr),
        }),
      ),
    /NEXT_REDIRECT/,
  );
  const zahlung = (await data.listZahlungen(eventNr))[0];

  const result = await actions.updateZahlungStatusAction(
    eventNr,
    zahlung.zahlungNr,
    {},
    formData({ status: "offen", statusBestaetigt: "on" }),
  );
  assert.ok(result.fehler, "Rückschritt wird abgelehnt");
  assert.equal((await data.listBuchungen(eventNr))[0].status, "bezahlt");
});

test("Eine Wahrheit: Buchung ohne ausgehende Zahlung wird nicht veraendert", async () => {
  const eventNr = await makeEvent();
  const buchungNr = await makeBuchung(eventNr);
  await data.updateBuchungStatus(buchungNr, "schriftlichBestaetigt");

  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({ status: "bezahlt" }),
      ),
    /NEXT_REDIRECT/,
  );

  assert.equal(
    (await data.listBuchungen(eventNr))[0].status,
    "schriftlichBestaetigt",
    "eingehende Zahlung verändert die Buchung nicht",
  );
});

test("Uebersicht: Kundenzahlungen zaehlen nie zu 'ausgegeben'", async () => {
  const eventNr = await makeEvent();
  await makeBuchung(eventNr, "4000");

  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({ status: "bezahlt" }),
      ),
    /NEXT_REDIRECT/,
  );

  const budget = await data.getEventBudget(eventNr);
  assert.equal(budget?.ausgegeben, 0, "Kundenzahlung zählt nicht als ausgegeben");

  const uebersicht = await data.getZahlungsuebersicht(eventNr);
  assert.equal(uebersicht.bezahltEingehend, 7500);
  assert.equal(uebersicht.bezahltAusgehend, 0);
});

async function makeAnfrageEvent(): Promise<number> {
  const parsed = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Anfrage GmbH",
    bezeichnung: "Anfrage-Event",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "10",
    gesamtbudget: "10000",
    status: "Anfrage",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Event ungültig");
  return data.createEvent(parsed.value);
}

test("Anzahlung eingegangen hebt ein Event von 'Anfrage' auf 'Planung'", async () => {
  const eventNr = await makeAnfrageEvent();
  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm(),
      ),
    /NEXT_REDIRECT/,
  );
  const zahlung = (await data.listZahlungen(eventNr))[0];

  await actions.updateZahlungStatusAction(
    eventNr,
    zahlung.zahlungNr,
    {},
    formData({ status: "bezahlt", statusBestaetigt: "on" }),
  );
  assert.equal((await data.getEvent(eventNr))?.status, "Planung");
});

test("direkt bezahlte Anzahlung hebt 'Anfrage' auf 'Planung'", async () => {
  const eventNr = await makeAnfrageEvent();
  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm({ status: "bezahlt" }),
      ),
    /NEXT_REDIRECT/,
  );
  assert.equal((await data.getEvent(eventNr))?.status, "Planung");
});

test("Anzahlung bezahlt ändert einen späteren Status nicht", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm(),
      ),
    /NEXT_REDIRECT/,
  );
  const zahlung = (await data.listZahlungen(eventNr))[0];

  await actions.updateZahlungStatusAction(
    eventNr,
    zahlung.zahlungNr,
    {},
    formData({ status: "bezahlt", statusBestaetigt: "on" }),
  );
  assert.equal((await data.getEvent(eventNr))?.status, "Bestaetigt");
});

test("updateZahlungStatusAction: ohne Bestätigung keine Änderung", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createZahlungAction(
        eventNr,
        { errors: {}, values: {} as never },
        zahlungForm(),
      ),
    /NEXT_REDIRECT/,
  );
  const zahlung = (await data.listZahlungen(eventNr))[0];

  const result = await actions.updateZahlungStatusAction(
    eventNr,
    zahlung.zahlungNr,
    {},
    formData({ status: "bezahlt" }),
  );
  assert.ok(result.fehler, "ohne Bestätigung wird abgelehnt");
  assert.equal((await data.listZahlungen(eventNr))[0].status, "offen");
});
