import { test } from "node:test";
import assert from "node:assert/strict";
import { berechneFaelligkeit } from "../lib/aufgaben.ts";
import {
  BESTAETIGUNGS_FRIST_TAGE,
  pruefeBuchungsfrist,
} from "../lib/buchungen.ts";
import {
  RESTZAHLUNG_TAGE_VOR_EVENT,
  berechneRestzahlungFaelligkeit,
} from "../lib/zahlungen.ts";

/**
 * BR5: Bei einer Datumsänderung werden nur die rechnerischen Fristen
 * automatisch angepasst (Restzahlung, Cutoff-Datum, "X Tage vor Event").
 *
 * Der volle Ablauf "Eventdatum ändern" ist F-009. Diese Tests sichern die
 * Grundlage: alle rechnerischen Fristen sind reine Funktionen des
 * Eventdatums, verschieben sich also mit dem Datum um genau dieselbe Zahl
 * von Tagen. Feste Daten werden nicht angefasst.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Datum als YYYY-MM-DD in lokaler Zeit (toISOString rechnet nach UTC). */
function ymd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

function plusTage(date: Date, tage: number): Date {
  return new Date(date.getTime() + tage * DAY_MS);
}

const EVENTDATUM = new Date("2026-06-15T00:00:00");

test("BR5: alle rechnerischen Fristen hängen am Eventdatum", () => {
  assert.equal(RESTZAHLUNG_TAGE_VOR_EVENT, 14);
  assert.equal(BESTAETIGUNGS_FRIST_TAGE, 21);

  // Restzahlung: 14 Tage vor dem Event.
  assert.equal(
    ymd(berechneRestzahlungFaelligkeit(EVENTDATUM)),
    "2026-06-01",
  );

  // Cutoff (schriftliche Bestätigung): 21 Tage vor dem Event.
  assert.equal(
    ymd(pruefeBuchungsfrist(EVENTDATUM, []).frist),
    "2026-05-25",
  );

  // "X Tage vor Event": 21 Tage vor dem Event.
  assert.equal(ymd(berechneFaelligkeit(EVENTDATUM, 21)), "2026-05-25");
});

test("BR5: Datumsänderung verschiebt alle rechnerischen Fristen mit", () => {
  const neuesDatum = plusTage(EVENTDATUM, 30); // +30 Tage

  const restVorher = berechneRestzahlungFaelligkeit(EVENTDATUM);
  const restNachher = berechneRestzahlungFaelligkeit(neuesDatum);
  assert.equal(ymd(restNachher), "2026-07-01");
  assert.equal(
    restNachher.getTime() - restVorher.getTime(),
    30 * DAY_MS,
    "Restzahlung verschiebt sich um dieselbe Zahl von Tagen",
  );

  const cutoffVorher = pruefeBuchungsfrist(EVENTDATUM, []).frist;
  const cutoffNachher = pruefeBuchungsfrist(neuesDatum, []).frist;
  assert.equal(ymd(cutoffNachher), "2026-06-24");
  assert.equal(
    cutoffNachher.getTime() - cutoffVorher.getTime(),
    30 * DAY_MS,
    "Cutoff verschiebt sich um dieselbe Zahl von Tagen",
  );

  const aufgabeVorher = berechneFaelligkeit(EVENTDATUM, 7);
  const aufgabeNachher = berechneFaelligkeit(neuesDatum, 7);
  assert.equal(ymd(aufgabeNachher), "2026-07-08");
  assert.equal(
    aufgabeNachher.getTime() - aufgabeVorher.getTime(),
    30 * DAY_MS,
    "„X Tage vor Event“ verschiebt sich um dieselbe Zahl von Tagen",
  );
});

test("BR5: der Abstand zum Event bleibt bei jeder Datumsänderung gleich", () => {
  const daten = [
    new Date("2026-01-01T00:00:00"),
    new Date("2026-06-15T00:00:00"),
    new Date("2027-03-09T00:00:00"),
  ];

  for (const datum of daten) {
    assert.equal(
      Math.round(
        (datum.getTime() - berechneRestzahlungFaelligkeit(datum).getTime()) /
          DAY_MS,
      ),
      RESTZAHLUNG_TAGE_VOR_EVENT,
    );
    assert.equal(
      Math.round(
        (datum.getTime() - pruefeBuchungsfrist(datum, []).frist.getTime()) /
          DAY_MS,
      ),
      BESTAETIGUNGS_FRIST_TAGE,
    );
    for (const tage of [0, 3, 21, 60]) {
      assert.equal(
        Math.round(
          (datum.getTime() - berechneFaelligkeit(datum, tage).getTime()) /
            DAY_MS,
        ),
        tage,
      );
    }
  }
});
