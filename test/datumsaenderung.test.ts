import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ermittleDatumsauswirkung,
  HINWEIS_KEINE_NACHRICHT,
} from "../lib/datumsaenderung.ts";

/**
 * F-009 / BR5: Bei einer Datumsänderung verschieben sich nur die
 * rechnerischen Fristen (Restzahlung, Cutoff, "X Tage vor Event"). Alles
 * andere bleibt unverändert und wird nur als Hinweis gezeigt.
 */

function ymd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

const ALT = new Date("2026-06-15T00:00:00");
const NEU = new Date("2026-07-15T00:00:00"); // +30 Tage

function verschiebung(
  bezeichnung: string,
  auswirkung: ReturnType<typeof ermittleDatumsauswirkung>,
) {
  const v = auswirkung.verschiebungen.find((x) => x.bezeichnung === bezeichnung);
  assert.ok(v, `Verschiebung „${bezeichnung}“ fehlt`);
  return v;
}

test("BR5: Restzahlung, Cutoff und „X Tage vor Event“ verschieben sich", () => {
  const auswirkung = ermittleDatumsauswirkung({
    eventdatumAlt: ALT,
    eventdatumNeu: NEU,
    aufgaben: [{ titel: "Begehung", tageVorEvent: 21, faelligkeit: null }],
    zahlungen: [{ zahlungsart: "Restzahlung" }, { zahlungsart: "Anzahlung" }],
  });

  const rest = verschiebung("Restzahlung fällig", auswirkung);
  assert.equal(ymd(rest.alt), "2026-06-01");
  assert.equal(ymd(rest.neu), "2026-07-01");

  const cutoff = verschiebung("Bestätigungs-Cutoff", auswirkung);
  assert.equal(ymd(cutoff.alt), "2026-05-25");
  assert.equal(ymd(cutoff.neu), "2026-06-24");

  const termin = auswirkung.verschiebungen.find((x) =>
    x.bezeichnung.includes("Begehung"),
  );
  assert.ok(termin);
  assert.equal(ymd(termin.alt), "2026-05-25");
  assert.equal(ymd(termin.neu), "2026-06-24");
});

test("BR5: ohne Restzahlung gibt es keine Restzahlungs-Verschiebung", () => {
  const auswirkung = ermittleDatumsauswirkung({
    eventdatumAlt: ALT,
    eventdatumNeu: NEU,
    aufgaben: [],
    zahlungen: [{ zahlungsart: "Anzahlung" }],
  });
  assert.equal(
    auswirkung.verschiebungen.some((v) => v.bezeichnung.includes("Restzahlung")),
    false,
  );
});

test("BR5: feste Termine und andere Zahlungen bleiben und werden als Hinweis gezeigt", () => {
  const auswirkung = ermittleDatumsauswirkung({
    eventdatumAlt: ALT,
    eventdatumNeu: NEU,
    aufgaben: [
      { titel: "Briefing", tageVorEvent: null, faelligkeit: new Date("2026-05-20T00:00:00") },
    ],
    zahlungen: [{ zahlungsart: "Anzahlung" }],
  });

  assert.ok(auswirkung.hinweise.includes("Feste Termine bleiben unverändert."));
  assert.ok(
    auswirkung.hinweise.some((h) => h.includes("Anzahlung")),
  );
  assert.ok(auswirkung.hinweise.includes(HINWEIS_KEINE_NACHRICHT));
  // Kein fester Termin taucht als Verschiebung auf.
  assert.equal(
    auswirkung.verschiebungen.some((v) => v.bezeichnung.includes("Briefing")),
    false,
  );
});
