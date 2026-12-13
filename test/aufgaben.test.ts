import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BALD_TAGE,
  berechneFaelligkeit,
  pruefeFrist,
  sortiereAufgaben,
  validateAufgabeInput,
  EMPTY_AUFGABE_INPUT,
  erlaubteFolgeAufgabenstatus,
  istAufgabenstatusRueckschritt,
  type AufgabeInput,
} from "../lib/aufgaben.ts";

function input(overrides: Partial<AufgabeInput> = {}): AufgabeInput {
  return { ...EMPTY_AUFGABE_INPUT, titel: "Location-Begehung", ...overrides };
}

/** Datum als YYYY-MM-DD in lokaler Zeit (toISOString rechnet nach UTC). */
function ymd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

test("BR5: Faelligkeit als X Tage vor Event wird berechnet", () => {
  const eventdatum = new Date("2026-06-15T00:00:00");
  assert.equal(
    ymd(berechneFaelligkeit(eventdatum, 21)),
    "2026-05-25",
  );
  assert.equal(
    ymd(berechneFaelligkeit(eventdatum, 0)),
    "2026-06-15",
  );
});

test("pruefeFrist: erledigte Aufgabe ist immer erledigt", () => {
  const zustand = pruefeFrist({
    faelligkeit: new Date("2020-01-01T00:00:00"),
    status: "erledigt",
  });
  assert.equal(zustand.zustand, "erledigt");
  assert.equal(zustand.faelligkeit, null);
});

test("pruefeFrist: Aufgabe ohne Datum ist offen", () => {
  assert.equal(
    pruefeFrist({ faelligkeit: null, status: "offen" }).zustand,
    "offen",
  );
});

test("pruefeFrist: vergangenes Datum ist ueberfaellig", () => {
  const zustand = pruefeFrist(
    { faelligkeit: new Date("2026-06-10T00:00:00"), status: "offen" },
    new Date("2026-06-15T00:00:00"),
  );
  assert.equal(zustand.zustand, "ueberfaellig");
  assert.equal(zustand.tageBisFaelligkeit, -5);
});

test("pruefeFrist: innerhalb des Vorwarnfensters ist bald", () => {
  const zustand = pruefeFrist(
    { faelligkeit: new Date("2026-06-20T00:00:00"), status: "offen" },
    new Date("2026-06-15T00:00:00"),
  );
  assert.equal(zustand.zustand, "bald");
  assert.equal(zustand.tageBisFaelligkeit, BALD_TAGE - 2);
});

test("pruefeFrist: weit in der Zukunft ist offen", () => {
  const zustand = pruefeFrist(
    { faelligkeit: new Date("2026-08-01T00:00:00"), status: "offen" },
    new Date("2026-06-15T00:00:00"),
  );
  assert.equal(zustand.zustand, "offen");
});

test("sortiereAufgaben: offene zuerst, dann nach Faelligkeit, ohne Datum zuletzt", () => {
  const sortiert = sortiereAufgaben([
    { id: "c", status: "erledigt", faelligkeit: new Date("2026-01-01") },
    { id: "b", status: "offen", faelligkeit: new Date("2026-07-01") },
    { id: "a", status: "offen", faelligkeit: new Date("2026-06-01") },
    { id: "d", status: "offen", faelligkeit: null },
  ]);
  assert.deepEqual(
    sortiert.map((a) => a.id),
    ["a", "b", "d", "c"],
  );
});

test("validateAufgabeInput: gueltige Aufgabe", () => {
  const result = validateAufgabeInput(input());
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.titel, "Location-Begehung");
  assert.equal(result.value.art, "Aufgabe");
  assert.equal(result.value.status, "offen");
});

test("validateAufgabeInput: Titel ist Pflicht", () => {
  const result = validateAufgabeInput(input({ titel: "  " }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.titel);
});

test("validateAufgabeInput: festes Datum wird uebernommen", () => {
  const result = validateAufgabeInput(input({ faelligkeit: "2026-06-01" }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(
    result.value.faelligkeit ? ymd(result.value.faelligkeit) : null,
    "2026-06-01",
  );
  assert.equal(result.value.tageVorEvent, null);
});

test("validateAufgabeInput: X Tage vor Event wird uebernommen", () => {
  const result = validateAufgabeInput(input({ tageVorEvent: "21" }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.tageVorEvent, 21);
  assert.equal(result.value.faelligkeit, null);
});

test("validateAufgabeInput: Datum und Tage gleichzeitig ist ungueltig", () => {
  const result = validateAufgabeInput(
    input({ faelligkeit: "2026-06-01", tageVorEvent: "7" }),
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.faelligkeit);
});

test("validateAufgabeInput: negative Tage sind ungueltig", () => {
  const result = validateAufgabeInput(input({ tageVorEvent: "-3" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.tageVorEvent);
});

test("validateAufgabeInput: neue Person braucht eine gueltige Rolle", () => {
  const ohneRolle = validateAufgabeInput(input({ verantwortlichName: "Tom" }));
  assert.equal(ohneRolle.ok, false);
  if (!ohneRolle.ok) assert.ok(ohneRolle.errors.verantwortlichRolle);

  const mitRolle = validateAufgabeInput(
    input({ verantwortlichName: "Tom", verantwortlichRolle: "Helferin" }),
  );
  assert.equal(mitRolle.ok, true);
  if (mitRolle.ok) {
    assert.equal(mitRolle.value.verantwortlichName, "Tom");
    assert.equal(mitRolle.value.verantwortlichRolle, "Helferin");
  }
});

test("validateAufgabeInput: bestehende Person wird uebernommen", () => {
  const result = validateAufgabeInput(
    input({ verantwortlichNr: "5", verantwortlichName: "" }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.verantwortlichNr, 5);
});

test("Aufgabenstatus nur vorwärts: erlaubteFolgeAufgabenstatus", () => {
  assert.deepEqual(erlaubteFolgeAufgabenstatus("offen"), ["offen", "erledigt"]);
  assert.deepEqual(erlaubteFolgeAufgabenstatus("erledigt"), ["erledigt"]);
});

test("Aufgabenstatus nur vorwärts: istAufgabenstatusRueckschritt", () => {
  assert.equal(istAufgabenstatusRueckschritt("erledigt", "offen"), true);
  assert.equal(istAufgabenstatusRueckschritt("offen", "erledigt"), false);
});
