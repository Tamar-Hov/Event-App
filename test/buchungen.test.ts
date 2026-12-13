import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BUCHUNGSSTATUS,
  EMPTY_BUCHUNG_INPUT,
  GEWERKE,
  istBestaetigt,
  pruefeBuchungsfrist,
  validateBuchungInput,
  erlaubteFolgeBuchungsstatus,
  istBuchungsstatusRueckschritt,
  type BuchungInput,
  type Buchungsstatus,
} from "../lib/buchungen.ts";

function input(overrides: Partial<BuchungInput> = {}): BuchungInput {
  return {
    ...EMPTY_BUCHUNG_INPUT,
    dienstleisterName: "Catering Meyer",
    gewerk: "Catering",
    vereinbarteLeistung: "Buffet für 120 Gäste",
    vereinbarteMenge: "1 Buffet",
    preis: "4500",
    status: "angefragt",
    ...overrides,
  };
}

function buchung(status: Buchungsstatus, name = "Catering Meyer") {
  return { buchungNr: 1, dienstleisterName: name, status };
}

test("gültige Buchung wird geparst und trimmt Felder", () => {
  const result = validateBuchungInput(
    input({ dienstleisterName: "  Catering Meyer  ", preis: "4500,50" }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.dienstleisterName, "Catering Meyer");
  assert.equal(result.value.gewerk, "Catering");
  assert.equal(result.value.preis, 4500.5);
  assert.equal(result.value.dienstleisterNr, null);
});

test("leere Menge wird zu null", () => {
  const result = validateBuchungInput(input({ vereinbarteMenge: "   " }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.vereinbarteMenge, null);
});

test("vorhandener Dienstleister wird als Nummer übernommen", () => {
  const result = validateBuchungInput(
    input({ dienstleisterNr: "3", dienstleisterName: "" }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.dienstleisterNr, 3);
});

test("ohne Dienstleister und ohne Auswahl kommt ein Fehler", () => {
  const result = validateBuchungInput(
    input({ dienstleisterNr: "", dienstleisterName: "" }),
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.dienstleisterName);
});

test("eigenes Gewerk wird akzeptiert (offenes Vokabular)", () => {
  const result = validateBuchungInput(input({ gewerk: "Feuerwerk" }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.gewerk, "Feuerwerk");
});

test("leeres Gewerk wird abgelehnt", () => {
  const result = validateBuchungInput(input({ gewerk: "   " }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.gewerk);
});

test("fehlende Leistung wird gemeldet", () => {
  const result = validateBuchungInput(input({ vereinbarteLeistung: "" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.vereinbarteLeistung);
});

test("Preis darf nicht negativ sein, 0 ist erlaubt", () => {
  assert.equal(validateBuchungInput(input({ preis: "-1" })).ok, false);
  assert.equal(validateBuchungInput(input({ preis: "0" })).ok, true);
});

test("unbekannter Buchungsstatus wird abgelehnt", () => {
  const result = validateBuchungInput(input({ status: "gelöscht" }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.status);
});

test("alle Gewerke aus der Liste sind gültig", () => {
  for (const gewerk of GEWERKE) {
    const result = validateBuchungInput(input({ gewerk }));
    assert.equal(result.ok, true, `Gewerk ${gewerk} sollte gültig sein`);
  }
});

test("alle Buchungsstatus sind gültig", () => {
  for (const status of BUCHUNGSSTATUS) {
    const result = validateBuchungInput(input({ status }));
    assert.equal(result.ok, true, `Status ${status} sollte gültig sein`);
  }
});

test("BR2: nur schriftlich bestätigt und weiter gilt als bestätigt", () => {
  assert.equal(istBestaetigt("angefragt"), false);
  assert.equal(istBestaetigt("zugesagt"), false, "mündliche Zusage zählt nicht");
  assert.equal(istBestaetigt("schriftlichBestaetigt"), true);
  assert.equal(istBestaetigt("geleistet"), true);
  assert.equal(istBestaetigt("bezahlt"), true);
});

test("BR2: alle Buchungen bestätigt ergeben erfuellt", () => {
  const eventdatum = new Date("2026-06-15T00:00:00");
  const jetzt = new Date("2026-04-01T00:00:00");
  const result = pruefeBuchungsfrist(
    eventdatum,
    [buchung("schriftlichBestaetigt"), buchung("bezahlt", "Fotograf")],
    jetzt,
  );
  assert.equal(result.zustand, "erfuellt");
  assert.equal(result.offene.length, 0);
});

test("BR2: nicht bestätigt weit vor der Frist ergibt offen", () => {
  const eventdatum = new Date("2026-06-15T00:00:00");
  const jetzt = new Date("2026-04-01T00:00:00");
  const result = pruefeBuchungsfrist(eventdatum, [buchung("zugesagt")], jetzt);
  assert.equal(result.zustand, "offen");
  assert.equal(result.offene.length, 1);
});

test("BR2: genau 21 Tage vor dem Event ist die Frist erreicht (bald)", () => {
  const eventdatum = new Date("2026-06-15T00:00:00");
  const frist = new Date("2026-05-25T00:00:00"); // 21 Tage vorher
  const result = pruefeBuchungsfrist(eventdatum, [buchung("angefragt")], frist);
  assert.equal(result.tageBisFrist, 0);
  assert.equal(result.zustand, "bald");
});

test("BR2: ein Tag nach der Frist ist überfällig", () => {
  const eventdatum = new Date("2026-06-15T00:00:00");
  const nachFrist = new Date("2026-05-26T00:00:00");
  const result = pruefeBuchungsfrist(
    eventdatum,
    [buchung("zugesagt", "Fotograf")],
    nachFrist,
  );
  assert.equal(result.zustand, "ueberfaellig");
  assert.equal(result.offene[0].dienstleisterName, "Fotograf");
});

test("BR2: Frist ist exakt 21 Tage vor dem Eventdatum", () => {
  const eventdatum = new Date("2026-06-15T00:00:00");
  const result = pruefeBuchungsfrist(eventdatum, [], new Date("2026-01-01"));
  assert.equal(result.frist.getFullYear(), 2026);
  assert.equal(result.frist.getMonth(), 4);
  assert.equal(result.frist.getDate(), 25);
});

test("Buchungsstatus nur vorwärts: erlaubteFolgeBuchungsstatus", () => {
  assert.deepEqual(erlaubteFolgeBuchungsstatus("angefragt"), [
    "angefragt",
    "zugesagt",
    "schriftlichBestaetigt",
    "geleistet",
    "bezahlt",
  ]);
  assert.deepEqual(erlaubteFolgeBuchungsstatus("geleistet"), [
    "geleistet",
    "bezahlt",
  ]);
});

test("Buchungsstatus nur vorwärts: istBuchungsstatusRueckschritt", () => {
  assert.equal(istBuchungsstatusRueckschritt("bezahlt", "angefragt"), true);
  assert.equal(istBuchungsstatusRueckschritt("angefragt", "bezahlt"), false);
});
