import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let actions: typeof import("../app/kunden/actions.ts");
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");

before(async () => {
  dbFile = setupTestDatabase();
  actions = await import("../app/kunden/actions.ts");
  data = await import("../lib/event-data.ts");
  events = await import("../lib/events.ts");
});

after(() => {
  cleanupTestDatabase(dbFile);
});

function stammdaten(
  name: string,
  overrides: Record<string, string> = {},
): FormData {
  const fd = new FormData();
  fd.set("name", name);
  fd.set("kontakt", "Frau Meier · 0341 1234567");
  for (const [key, value] of Object.entries(overrides)) fd.set(key, value);
  return fd;
}

async function createViaAction(name: string): Promise<number> {
  await assert.rejects(
    () =>
      actions.createKundeAction({ errors: {}, values: {} as never }, stammdaten(name)),
    /NEXT_REDIRECT:\/kunden\/\d+\?gespeichert=1/,
  );
  const kunde = (await data.listKunden()).find((k) => k.name === name);
  assert.ok(kunde, "Kunde wurde angelegt");
  return kunde!.kundeNr;
}

test("createKundeAction: legt Stammdaten an", async () => {
  const nr = await createViaAction("Stadt Musterstadt");
  const kunde = await data.getKunde(nr);
  assert.ok(kunde);
  assert.equal(kunde?.name, "Stadt Musterstadt");
  assert.equal(kunde?.kontakt, "Frau Meier · 0341 1234567");
  assert.equal(kunde?.wiederkehrend, false);
});

test("createKundeAction: lehnt fehlenden Namen ab, ohne zu speichern", async () => {
  const vorher = (await data.listKunden()).length;
  const result = await actions.createKundeAction(
    { errors: {}, values: {} as never },
    stammdaten("", { name: "" }),
  );
  assert.ok(result.errors.name);
  const nachher = (await data.listKunden()).length;
  assert.equal(nachher, vorher);
});

test("updateKundeAction: aktualisiert Stammdaten inkl. wiederkehrend", async () => {
  const nr = await createViaAction("Museumsverein");

  await assert.rejects(
    () =>
      actions.updateKundeAction(
        nr,
        { errors: {}, values: {} as never },
        stammdaten("Museumsverein e.V.", {
          kontakt: "neu",
          wiederkehrend: "on",
        }),
      ),
    new RegExp(`NEXT_REDIRECT:/kunden/${nr}\\?gespeichert=1`),
  );

  const aktualisiert = await data.getKunde(nr);
  assert.ok(aktualisiert);
  assert.equal(aktualisiert?.name, "Museumsverein e.V.");
  assert.equal(aktualisiert?.kontakt, "neu");
  assert.equal(aktualisiert?.wiederkehrend, true);
});

test("Übernahme in ein Event: Kunde wird verknüpft und gelistet", async () => {
  const kundeNr = await createViaAction("Stadt Beispieldorf");

  const parsed = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeNr: String(kundeNr),
    bezeichnung: "Jahrestagung 2026",
    eventtyp: "Tagung",
    eventdatum: "2026-06-15",
    gaestezahl: "120",
    gesamtbudget: "25000",
    status: "Bestaetigt",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Event ungültig");
  const eventNr = await data.createEvent(parsed.value);

  const eventsDesKunden = await data.listKundenEvents(kundeNr);
  assert.equal(eventsDesKunden.length, 1);
  assert.equal(eventsDesKunden[0].eventNr, eventNr);
  assert.equal(eventsDesKunden[0].bezeichnung, "Jahrestagung 2026");

  const uebersicht = (await data.listKundenUebersicht()).find(
    (k) => k.kundeNr === kundeNr,
  );
  assert.equal(uebersicht?.anzahlEvents, 1);
  assert.equal(uebersicht?.wiederkehrend, false);
});
