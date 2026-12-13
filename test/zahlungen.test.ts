import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ANZAHLUNG_PROZENT,
  BALD_TAGE,
  RESTZAHLUNG_TAGE_VOR_EVENT,
  berechneAnzahlung,
  berechneBuchungStatusAusZahlungen,
  berechneRestzahlung,
  berechneRestzahlungFaelligkeit,
  pruefeAnzahlungspflicht,
  pruefeZahlungsfrist,
  validateZahlungInput,
  EMPTY_ZAHUNG_INPUT,
  erlaubteFolgeZahlungsstatus,
  istZahlungsstatusRueckschritt,
} from "../lib/zahlungen.ts";

test("BR1: Anzahlung betraegt 30 % des geplanten Budgets", () => {
  assert.equal(ANZAHLUNG_PROZENT, 30);
  assert.equal(berechneAnzahlung(10000), 3000);
  assert.equal(berechneAnzahlung(25000), 7500);
  assert.equal(berechneAnzahlung(0), 0);
});

test("BR1: Restzahlung ist Budget minus Anzahlung", () => {
  assert.equal(berechneRestzahlung(10000), 7000);
  assert.equal(berechneRestzahlung(25000), 17500);
  assert.equal(berechneRestzahlung(0), 0);
});

test("BR1: Restzahlung ist 14 Tage vor dem Event faellig", () => {
  assert.equal(RESTZAHLUNG_TAGE_VOR_EVENT, 14);
  const eventdatum = new Date("2026-06-15T00:00:00");
  const faellig = berechneRestzahlungFaelligkeit(eventdatum);
  assert.equal(faellig.getFullYear(), 2026);
  assert.equal(faellig.getMonth(), 5);
  assert.equal(faellig.getDate(), 1);
});

test("Frist: offene Zahlung mit Datum in der Zukunft ist 'offen'", () => {
  const jetzt = new Date("2026-06-01T00:00:00");
  const faelligkeit = new Date("2026-06-15T00:00:00");
  const result = pruefeZahlungsfrist({ faelligkeit, status: "offen" }, jetzt);
  assert.equal(result.zustand, "offen");
  assert.equal(result.tageBisFaelligkeit, 14);
});

test("Frist: innerhalb von 7 Tagen ist 'bald'", () => {
  const jetzt = new Date("2026-06-10T00:00:00");
  const faelligkeit = new Date("2026-06-15T00:00:00");
  const result = pruefeZahlungsfrist({ faelligkeit, status: "offen" }, jetzt);
  assert.equal(BALD_TAGE, 7);
  assert.equal(result.zustand, "bald");
  assert.equal(result.tageBisFaelligkeit, 5);
});

test("Frist: vergangenes Datum ist 'ueberfaellig'", () => {
  const jetzt = new Date("2026-06-20T00:00:00");
  const faelligkeit = new Date("2026-06-15T00:00:00");
  const result = pruefeZahlungsfrist({ faelligkeit, status: "offen" }, jetzt);
  assert.equal(result.zustand, "ueberfaellig");
});

test("Frist: bezahlte Zahlung ist immer 'bezahlt'", () => {
  const jetzt = new Date("2026-06-20T00:00:00");
  const faelligkeit = new Date("2026-06-15T00:00:00");
  const result = pruefeZahlungsfrist({ faelligkeit, status: "bezahlt" }, jetzt);
  assert.equal(result.zustand, "bezahlt");
});

test("BR1: 'angefragt' ist ohne Anzahlung erlaubt (keine Warnung)", () => {
  const result = pruefeAnzahlungspflicht({
    buchungsstatus: "angefragt",
    anzahlungBezahlt: false,
  });
  assert.equal(result.warnung, false);
});

test("BR1: ab 'zugesagt' ohne bezahlte Anzahlung gibt es eine Warnung", () => {
  for (const status of ["zugesagt", "schriftlichBestaetigt", "geleistet", "bezahlt"]) {
    const result = pruefeAnzahlungspflicht({
      buchungsstatus: status,
      anzahlungBezahlt: false,
    });
    assert.equal(result.warnung, true, `${status} sollte warnen`);
    assert.ok(result.grund);
  }
});

test("BR1: mit bezahlter Anzahlung keine Warnung", () => {
  const result = pruefeAnzahlungspflicht({
    buchungsstatus: "schriftlichBestaetigt",
    anzahlungBezahlt: true,
  });
  assert.equal(result.warnung, false);
});

test("Eine Wahrheit: ohne ausgehende Zahlung bleibt die Buchung unveraendert", () => {
  assert.equal(berechneBuchungStatusAusZahlungen([]), null);
});

test("Eine Wahrheit: alle ausgehenden Zahlungen bezahlt => Buchung 'bezahlt'", () => {
  assert.equal(
    berechneBuchungStatusAusZahlungen([{ status: "bezahlt" }, { status: "bezahlt" }]),
    "bezahlt",
  );
});

test("Eine Wahrheit: eine offene ausgehende Zahlung => Buchung 'geleistet'", () => {
  assert.equal(
    berechneBuchungStatusAusZahlungen([{ status: "bezahlt" }, { status: "offen" }]),
    "geleistet",
  );
});

test("Validierung: gueltige Zahlung wird geparst", () => {
  const result = validateZahlungInput({
    ...EMPTY_ZAHUNG_INPUT,
    richtung: "eingehend",
    zahlungsart: "Anzahlung",
    betrag: "3000",
    faelligkeit: "2026-06-01",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.betrag, 3000);
  assert.equal(result.value.richtung, "eingehend");
  assert.equal(result.value.zahlungsart, "Anzahlung");
  assert.equal(result.value.status, "offen");
});

test("Validierung: negativer Betrag und unbekannte Art werden abgelehnt", () => {
  const result = validateZahlungInput({
    ...EMPTY_ZAHUNG_INPUT,
    richtung: "ausgehend",
    zahlungsart: "Unfug",
    betrag: "-5",
  });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.betrag);
  assert.ok(result.errors.zahlungsart);
});

test("Zahlungsstatus nur vorwärts: erlaubteFolgeZahlungsstatus", () => {
  assert.deepEqual(erlaubteFolgeZahlungsstatus("offen"), ["offen", "bezahlt"]);
  assert.deepEqual(erlaubteFolgeZahlungsstatus("bezahlt"), ["bezahlt"]);
});

test("Zahlungsstatus nur vorwärts: istZahlungsstatusRueckschritt", () => {
  assert.equal(istZahlungsstatusRueckschritt("bezahlt", "offen"), true);
  assert.equal(istZahlungsstatusRueckschritt("offen", "bezahlt"), false);
});
