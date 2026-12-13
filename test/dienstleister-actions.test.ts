import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let actions: typeof import("../app/dienstleister/actions.ts");
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");
let buchungen: typeof import("../lib/buchungen.ts");

before(async () => {
  dbFile = setupTestDatabase();
  actions = await import("../app/dienstleister/actions.ts");
  data = await import("../lib/event-data.ts");
  events = await import("../lib/events.ts");
  buchungen = await import("../lib/buchungen.ts");
});

after(() => {
  cleanupTestDatabase(dbFile);
});

function formData(
  fields: Record<string, string>,
  gewerke: string[] = [],
): FormData {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  for (const gewerk of gewerke) fd.append("gewerke", gewerk);
  return fd;
}

function stammdaten(
  name: string,
  overrides: Record<string, string> = {},
  gewerke: string[] = ["Fotograf", "Technik"],
): FormData {
  return formData(
    {
      name,
      kontakt: "Anna Licht · 0170 1234567",
      bewertung: "4",
      notiz: "Stammdienstleister",
      zahlungsbedingungen: "30 % Anzahlung",
      stornobedingungen: "bis 3 Monate vorher kostenfrei",
      ...overrides,
    },
    gewerke,
  );
}

async function createViaAction(name: string): Promise<number> {
  await assert.rejects(
    () =>
      actions.createDienstleisterAction(
        { errors: {}, values: {} as never },
        stammdaten(name),
      ),
    /NEXT_REDIRECT:\/dienstleister\/\d+\?gespeichert=1/,
  );
  const dl = (await data.listDienstleister()).find((d) => d.name === name);
  assert.ok(dl, "Dienstleister wurde angelegt");
  return dl!.dienstleisterNr;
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

test("createDienstleisterAction: legt Stammdaten an", async () => {
  const nr = await createViaAction("Fotostudio Licht");
  const dl = await data.getDienstleister(nr);
  assert.ok(dl);
  assert.equal(dl?.name, "Fotostudio Licht");
  assert.equal(dl?.gewerke, "Fotograf, Technik");
  assert.equal(dl?.bewertung, 4);
  assert.equal(dl?.kontakt, "Anna Licht · 0170 1234567");
  assert.equal(dl?.zahlungsbedingungen, "30 % Anzahlung");
  assert.equal(dl?.stornobedingungen, "bis 3 Monate vorher kostenfrei");
});

test("createDienstleisterAction: lehnt fehlenden Namen ab, ohne zu speichern", async () => {
  const vorher = (await data.listDienstleister()).length;
  const result = await actions.createDienstleisterAction(
    { errors: {}, values: {} as never },
    stammdaten("", { name: "" }),
  );
  assert.ok(result.errors.name);
  const nachher = (await data.listDienstleister()).length;
  assert.equal(nachher, vorher);
});

test("updateDienstleisterAction: aktualisiert Stammdaten (BR4)", async () => {
  const nr = await createViaAction("Catering Meyer");

  await assert.rejects(
    () =>
      actions.updateDienstleisterAction(
        nr,
        { errors: {}, values: {} as never },
        formData(
          {
            name: "Catering Meyer GmbH",
            kontakt: "neu",
            bewertung: "5",
            notiz: "",
            zahlungsbedingungen: "50 % Anzahlung",
            stornobedingungen: "unter 3 Wochen 50 %",
          },
          ["Catering"],
        ),
      ),
    new RegExp(`NEXT_REDIRECT:/dienstleister/${nr}\\?gespeichert=1`),
  );

  const aktualisiert = await data.getDienstleister(nr);
  assert.ok(aktualisiert);
  assert.equal(aktualisiert?.name, "Catering Meyer GmbH");
  assert.equal(aktualisiert?.gewerke, "Catering");
  assert.equal(aktualisiert?.bewertung, 5);
  assert.equal(aktualisiert?.stornobedingungen, "unter 3 Wochen 50 %");
  assert.equal(aktualisiert?.notiz, null);
});

test("listDienstleisterBuchungen: zeigt Buchungen mit Event", async () => {
  const nr = await createViaAction("Technik Nord");
  const eventNr = await makeEvent();

  const parsed = buchungen.validateBuchungInput({
    dienstleisterNr: String(nr),
    dienstleisterName: "",
    dienstleisterKontakt: "",
    gewerk: "Technik",
    vereinbarteLeistung: "Licht und Ton",
    vereinbarteMenge: "",
    preis: "1800",
    status: "zugesagt",
    istZusatzleistung: false,
    kundenFreigabe: false,
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Buchung ungültig");
  await data.createBuchung(eventNr, parsed.value);

  const liste = await data.listDienstleisterBuchungen(nr);
  assert.equal(liste.length, 1);
  assert.equal(liste[0].eventBezeichnung, "Jahrestagung 2026");
  assert.equal(liste[0].gewerk, "Technik");
  assert.equal(liste[0].preis, 1800);

  const uebersicht = (await data.listDienstleister()).find(
    (d) => d.dienstleisterNr === nr,
  );
  assert.equal(uebersicht?.anzahlBuchungen, 1);
});

test("eigenes Gewerk wird gespeichert und in listGewerke geführt", async () => {
  await assert.rejects(
    () =>
      actions.createDienstleisterAction(
        { errors: {}, values: {} as never },
        stammdaten("Pyro Meister", {}, ["Feuerwerk"]),
      ),
    /NEXT_REDIRECT/,
  );

  const dl = (await data.listDienstleister()).find(
    (d) => d.name === "Pyro Meister",
  );
  assert.ok(dl);
  assert.equal(dl?.gewerke, "Feuerwerk");

  const gewerke = await data.listGewerke();
  assert.equal(gewerke[0], "Catering", "Standard-Gewerke zuerst");
  assert.ok(gewerke.includes("Feuerwerk"), "eigenes Gewerk ist wählbar");
});
