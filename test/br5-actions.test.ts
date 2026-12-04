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

const DAY_MS = 24 * 60 * 60 * 1000;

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

async function eventMitAenderung(
  eventNr: number,
  neuesDatum: string,
): Promise<void> {
  const event = await data.getEvent(eventNr);
  assert.ok(event);
  if (!event) return;
  const parsed = events.validateEventInput({
    kundeNr: String(event.kundeNr),
    kundeName: event.kunde.name,
    kundeKontakt: event.kunde.kontakt ?? "",
    kundeWiederkehrend: event.kunde.wiederkehrend,
    bezeichnung: event.bezeichnung,
    eventtyp: event.eventtyp,
    eventdatum: neuesDatum,
    gaestezahl: String(event.gaestezahl),
    gesamtbudget: String(event.gesamtbudget),
    status: event.status,
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) throw new Error("Event ungültig");
  await data.updateEvent(eventNr, parsed.value);
}

test("BR5: Datumsänderung zieht „X Tage vor Event“ automatisch nach", async () => {
  const eventNr = await makeEvent("2026-06-15");

  const parsed = aufgaben.validateAufgabeInput({
    ...aufgaben.EMPTY_AUFGABE_INPUT,
    titel: "Location-Begehung",
    art: "Termin",
    tageVorEvent: "21",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  await data.createAufgabe(eventNr, parsed.value);

  assert.equal(
    ymd((await data.listAufgaben(eventNr))[0].faelligkeit as Date),
    "2026-05-25",
  );

  // Eventdatum +30 Tage: die Aufgabe verschiebt sich mit.
  await eventMitAenderung(eventNr, "2026-07-15");

  const aufgabe = (await data.listAufgaben(eventNr))[0];
  assert.equal(aufgabe.tageVorEvent, 21, "die Regel bleibt gespeichert");
  assert.equal(ymd(aufgabe.faelligkeit as Date), "2026-06-24");
});

test("BR5: festes Datum wird bei Datumsänderung nicht angefasst", async () => {
  const eventNr = await makeEvent("2026-06-15");

  const parsed = aufgaben.validateAufgabeInput({
    ...aufgaben.EMPTY_AUFGABE_INPUT,
    titel: "Festes Briefing",
    art: "Termin",
    faelligkeit: "2026-05-20",
  });
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  await data.createAufgabe(eventNr, parsed.value);

  await eventMitAenderung(eventNr, "2026-07-15");

  const aufgabe = (await data.listAufgaben(eventNr))[0];
  assert.equal(aufgabe.tageVorEvent, null);
  assert.equal(
    ymd(aufgabe.faelligkeit as Date),
    "2026-05-20",
    "festes Datum bleibt unverändert",
  );
});

test("BR5: Restzahlung ist auch nach Datumsänderung 14 Tage vor dem Event", async () => {
  const eventNr = await makeEvent("2026-06-15");
  const eventVorher = await data.getEvent(eventNr);
  assert.ok(eventVorher);
  if (!eventVorher) return;
  assert.equal(
    ymd(zahlungen.berechneRestzahlungFaelligkeit(eventVorher.eventdatum)),
    "2026-06-01",
  );

  await eventMitAenderung(eventNr, "2026-07-15");

  const eventNachher = await data.getEvent(eventNr);
  assert.ok(eventNachher);
  if (!eventNachher) return;
  const faellig = zahlungen.berechneRestzahlungFaelligkeit(
    eventNachher.eventdatum,
  );
  assert.equal(ymd(faellig), "2026-07-01");
  assert.equal(
    Math.round(
      (eventNachher.eventdatum.getTime() - faellig.getTime()) / DAY_MS,
    ),
    zahlungen.RESTZAHLUNG_TAGE_VOR_EVENT,
  );
});

test("BR5: Cutoff-Datum ist auch nach Datumsänderung 21 Tage vor dem Event", async () => {
  const eventNr = await makeEvent("2026-06-15");
  const eventVorher = await data.getEvent(eventNr);
  assert.ok(eventVorher);
  if (!eventVorher) return;
  assert.equal(
    ymd(
      (await import("../lib/buchungen.ts")).pruefeBuchungsfrist(
        eventVorher.eventdatum,
        [],
      ).frist,
    ),
    "2026-05-25",
  );

  await eventMitAenderung(eventNr, "2026-07-15");

  const eventNachher = await data.getEvent(eventNr);
  assert.ok(eventNachher);
  if (!eventNachher) return;
  const frist = (await import("../lib/buchungen.ts")).pruefeBuchungsfrist(
    eventNachher.eventdatum,
    [],
  ).frist;
  assert.equal(ymd(frist), "2026-06-24");
  assert.equal(
    Math.round((eventNachher.eventdatum.getTime() - frist.getTime()) / DAY_MS),
    21,
  );
});
