import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setupTestDatabase, cleanupTestDatabase } from "./support/testdb.ts";

let dbFile: string;
let data: typeof import("../lib/event-data.ts");
let events: typeof import("../lib/events.ts");
let aufgaben: typeof import("../lib/aufgaben.ts");
let zahlungen: typeof import("../lib/zahlungen.ts");

before(async () => {
  dbFile = setupTestDatabase();
  data = await import("../lib/event-data.ts");
  events = await import("../lib/events.ts");
  aufgaben = await import("../lib/aufgaben.ts");
  zahlungen = await import("../lib/zahlungen.ts");
});

after(() => {
  cleanupTestDatabase(dbFile);
});

function ymd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

async function makeEvent(eventdatum: string): Promise<number> {
  const parsed = events.validateEventInput({
    ...events.EMPTY_EVENT_INPUT,
    kundeName: "Stadt Musterstadt",
    bezeichnung: "Jahrestagung 2026",
    eventtyp: "Tagung",
    eventdatum,
    gaestezahl: "120",
    gesamtbudget: "25000",
    status: "Planung",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Event ungültig");
  return data.createEvent(parsed.value);
}

test("F-009: Datumsänderung verschiebt die Restzahlung, feste Daten bleiben", async () => {
  const eventNr = await makeEvent("2026-06-15");

  // Restzahlung mit alter Fälligkeit (14 Tage vor altem Datum).
  const rest = zahlungen.validateZahlungInput({
    ...zahlungen.EMPTY_ZAHUNG_INPUT,
    richtung: "eingehend",
    zahlungsart: "Restzahlung",
    betrag: "17500",
    faelligkeit: "2026-06-01",
    status: "offen",
  });
  assert.equal(rest.ok, true);
  if (!rest.ok) return;
  await data.createZahlung(eventNr, rest.value);

  // Feste Aufgabe (festes Datum).
  const fest = aufgaben.validateAufgabeInput({
    ...aufgaben.EMPTY_AUFGABE_INPUT,
    titel: "Briefing",
    art: "Termin",
    faelligkeit: "2026-05-20",
  });
  assert.equal(fest.ok, true);
  if (!fest.ok) return;
  await data.createAufgabe(eventNr, fest.value);

  // "X Tage vor Event"-Aufgabe.
  const xTage = aufgaben.validateAufgabeInput({
    ...aufgaben.EMPTY_AUFGABE_INPUT,
    titel: "Begehung",
    art: "Termin",
    tageVorEvent: "21",
  });
  assert.equal(xTage.ok, true);
  if (!xTage.ok) return;
  await data.createAufgabe(eventNr, xTage.value);

  // Datum +30 Tage ändern.
  const result = await data.aendereEventdatum(
    eventNr,
    new Date("2026-07-15T00:00:00"),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;

  // Eventdatum neu.
  const event = await data.getEvent(eventNr);
  assert.ok(event);
  if (!event) return;
  assert.equal(ymd(event.eventdatum), "2026-07-15");

  // Restzahlung wurde mitverschoben (14 Tage vor neuem Datum).
  const rows = await data.listZahlungen(eventNr);
  const restRow = rows.find((z) => z.zahlungsart === "Restzahlung");
  assert.ok(restRow?.faelligkeit);
  assert.equal(ymd(restRow!.faelligkeit as Date), "2026-07-01");

  // Feste Aufgabe bleibt, X-Tage-Aufgabe verschiebt sich.
  const aufgabenListe = await data.listAufgaben(eventNr);
  const briefing = aufgabenListe.find((a) => a.titel === "Briefing");
  assert.ok(briefing?.faelligkeit);
  assert.equal(ymd(briefing!.faelligkeit as Date), "2026-05-20");
  const begehung = aufgabenListe.find((a) => a.titel === "Begehung");
  assert.ok(begehung?.faelligkeit);
  assert.equal(ymd(begehung!.faelligkeit as Date), "2026-06-24");

  // Hinweis und Verschiebungen liegen vor.
  assert.ok(
    result.auswirkung.verschiebungen.some((v) =>
      v.bezeichnung.includes("Restzahlung"),
    ),
  );
  assert.ok(
    result.auswirkung.hinweise.some((h) => h.includes("keine Nachricht")),
  );
});

test("F-009: abgeschlossene Events lassen sich nicht verschieben", async () => {
  const eventNr = await makeEvent("2026-06-15");
  await data.updateEventStatus(eventNr, "Abgeschlossen");

  const result = await data.aendereEventdatum(
    eventNr,
    new Date("2026-07-15T00:00:00"),
  );
  assert.equal(result.ok, false);

  const event = await data.getEvent(eventNr);
  assert.ok(event);
  if (!event) return;
  assert.equal(ymd(event.eventdatum), "2026-06-15");
});
