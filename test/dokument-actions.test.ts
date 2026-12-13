import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let actions: typeof import("../app/events/dokument-actions.ts");
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");
let buchungen: typeof import("../lib/buchungen.ts");

before(async () => {
  dbFile = setupTestDatabase();
  actions = await import("../app/events/dokument-actions.ts");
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

async function makeEvent(): Promise<number> {
  const parsed = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Stadt Musterstadt",
    bezeichnung: "Jahrestagung 2026",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "120",
    gesamtbudget: "25000",
    status: "Bestaetigt",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Event ungültig");
  return data.createEvent(parsed.value);
}

async function makeBuchung(eventNr: number): Promise<number> {
  const parsed = buchungen.validateBuchungInput({
    dienstleisterNr: "",
    dienstleisterName: "Catering Meyer",
    dienstleisterKontakt: "",
    gewerk: "Catering",
    vereinbarteLeistung: "Buffet",
    vereinbarteMenge: "",
    preis: "4000",
    status: "geleistet",
    istZusatzleistung: false,
    kundenFreigabe: false,
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Buchung ungültig");
  return data.createBuchung(eventNr, parsed.value);
}

function dokumentForm(overrides: Record<string, string> = {}): FormData {
  return formData({
    bezeichnung: "Vertrag Location Schlossblick",
    dokumentart: "Vertrag",
    ablageart: "digital",
    ablageort: "/Vertraege/schlossblick.pdf",
    buchungNr: "",
    ...overrides,
  });
}

test("createDokumentAction: legt Dokument an und leitet zur Detailseite", async () => {
  const eventNr = await makeEvent();

  await assert.rejects(
    () =>
      actions.createDokumentAction(
        eventNr,
        { errors: {}, values: {} as never },
        dokumentForm(),
      ),
    new RegExp(`NEXT_REDIRECT:/events/${eventNr}\\?dokument=1`),
  );

  const liste = await data.listDokumente(eventNr);
  assert.equal(liste.length, 1);
  assert.equal(liste[0].bezeichnung, "Vertrag Location Schlossblick");
  assert.equal(liste[0].dokumentart, "Vertrag");
  assert.equal(liste[0].ablageart, "digital");
  assert.equal(liste[0].buchungNr, null);
  assert.equal(liste[0].buchungLabel, null);
});

test("createDokumentAction: lehnt fehlende Bezeichnung ab, ohne zu speichern", async () => {
  const eventNr = await makeEvent();
  const result = await actions.createDokumentAction(
    eventNr,
    { errors: {}, values: {} as never },
    dokumentForm({ bezeichnung: "" }),
  );
  assert.ok(result.errors.bezeichnung);
  assert.equal((await data.listDokumente(eventNr)).length, 0);
});

test("createDokumentAction: physisches Original braucht einen Ablageort", async () => {
  const eventNr = await makeEvent();
  const result = await actions.createDokumentAction(
    eventNr,
    { errors: {}, values: {} as never },
    dokumentForm({ ablageart: "physisch", ablageort: "" }),
  );
  assert.ok(result.errors.ablageort);
  assert.equal((await data.listDokumente(eventNr)).length, 0);
});

test("BR1: Rechnung an Buchung – offen bis die Buchung bezahlt ist", async () => {
  const eventNr = await makeEvent();
  const buchungNr = await makeBuchung(eventNr);

  await assert.rejects(
    () =>
      actions.createDokumentAction(
        eventNr,
        { errors: {}, values: {} as never },
        dokumentForm({
          bezeichnung: "Dienstleisterrechnung Catering",
          dokumentart: "Rechnung",
          buchungNr: String(buchungNr),
        }),
      ),
    /NEXT_REDIRECT/,
  );

  const liste = await data.listDokumente(eventNr);
  assert.equal(liste[0].buchungNr, buchungNr);
  assert.equal(liste[0].buchungStatus, "geleistet");
  assert.ok(liste[0].buchungLabel?.includes("Catering Meyer"));

  let uebersicht = await data.getDokumentuebersicht(eventNr);
  assert.equal(uebersicht.offeneRechnungen, 1);

  await data.updateBuchungStatus(buchungNr, "bezahlt");
  uebersicht = await data.getDokumentuebersicht(eventNr);
  assert.equal(uebersicht.offeneRechnungen, 0);
});

test("getDokumentuebersicht: zählt physische Originale", async () => {
  const eventNr = await makeEvent();
  await assert.rejects(
    () =>
      actions.createDokumentAction(
        eventNr,
        { errors: {}, values: {} as never },
        dokumentForm({
          bezeichnung: "Vertrag Location",
          ablageart: "physisch",
          ablageort: "Ordner 2026, Regal A",
        }),
      ),
    /NEXT_REDIRECT/,
  );
  await assert.rejects(
    () =>
      actions.createDokumentAction(
        eventNr,
        { errors: {}, values: {} as never },
        dokumentForm({ bezeichnung: "Angebot Fotograf", dokumentart: "Angebot" }),
      ),
    /NEXT_REDIRECT/,
  );

  const uebersicht = await data.getDokumentuebersicht(eventNr);
  assert.equal(uebersicht.gesamt, 2);
  assert.equal(uebersicht.physischeOriginale, 1);
});
