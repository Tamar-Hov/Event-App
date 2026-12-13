import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_DIENSTLEISTER_INPUT,
  gewerkeListe,
  parseGewerke,
  serialisiereGewerke,
  sortiereDienstleister,
  validateDienstleisterInput,
} from "../lib/dienstleister.ts";

function input(overrides: Record<string, string> = {}) {
  return { ...EMPTY_DIENSTLEISTER_INPUT, ...overrides };
}

test("Validierung: gültiger Dienstleister", () => {
  const result = validateDienstleisterInput(
    input({
      name: "Fotostudio Licht",
      kontakt: "Anna Licht · 0170 1234567",
      gewerke: "Fotograf, Technik",
      bewertung: "4",
      notiz: "Stammdienstleister",
      zahlungsbedingungen: "30 % Anzahlung, Rest 14 Tage vorher",
      stornobedingungen: "bis 3 Monate vorher kostenfrei",
    }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.name, "Fotostudio Licht");
  assert.equal(result.value.gewerke, "Fotograf, Technik");
  assert.equal(result.value.bewertung, 4);
});

test("Validierung: Name ist Pflicht", () => {
  const result = validateDienstleisterInput(input({ name: "   " }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.name);
});

test("Validierung: Bewertung nur von 1 bis 5", () => {
  assert.equal(validateDienstleisterInput(input({ name: "A", bewertung: "6" })).ok, false);
  assert.equal(validateDienstleisterInput(input({ name: "A", bewertung: "0" })).ok, false);
  assert.equal(validateDienstleisterInput(input({ name: "A", bewertung: "3" })).ok, true);
  assert.equal(validateDienstleisterInput(input({ name: "A", bewertung: "" })).ok, true);
});

test("Validierung: eigenes Gewerk wird akzeptiert (offenes Vokabular)", () => {
  const result = validateDienstleisterInput(
    input({ name: "A", gewerke: "Catering, Zauberei" }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.gewerke, "Catering, Zauberei");
});

test("Validierung: zu langes Gewerk wird gemeldet", () => {
  const result = validateDienstleisterInput(
    input({ name: "A", gewerke: "x".repeat(61) }),
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.gewerke);
});

test("parseGewerke: Standard zuerst, eigene danach, ohne Duplikate", () => {
  assert.deepEqual(parseGewerke("Technik, Catering, Technik"), [
    "Catering",
    "Technik",
  ]);
  assert.deepEqual(parseGewerke("Zauberei, Catering"), ["Catering", "Zauberei"]);
  assert.deepEqual(parseGewerke(""), []);
});

test("serialisiereGewerke: kanonische Reihenfolge", () => {
  assert.equal(serialisiereGewerke(["Technik", "Catering"]), "Catering, Technik");
});

test("gewerkeListe: leeres Feld ergibt leere Liste", () => {
  assert.deepEqual(gewerkeListe(null), []);
  assert.deepEqual(gewerkeListe(""), []);
  assert.deepEqual(gewerkeListe("Fotograf"), ["Fotograf"]);
});

test("BR4: Zahlungs- und Stornobedingungen werden übernommen", () => {
  const result = validateDienstleisterInput(
    input({
      name: "Catering Meyer",
      zahlungsbedingungen: "50 % bei Auftrag, 50 % am Eventtag",
      stornobedingungen: "unter 3 Wochen 50 % Stornogebühr",
    }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(
    result.value.zahlungsbedingungen,
    "50 % bei Auftrag, 50 % am Eventtag",
  );
  assert.equal(result.value.stornobedingungen, "unter 3 Wochen 50 % Stornogebühr");
});

test("Leere optionale Felder werden zu null", () => {
  const result = validateDienstleisterInput(input({ name: "Nur Name" }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.kontakt, null);
  assert.equal(result.value.gewerke, null);
  assert.equal(result.value.bewertung, null);
  assert.equal(result.value.notiz, null);
});

test("sortiereDienstleister: alphabetisch nach Name", () => {
  const sortiert = sortiereDienstleister([
    { name: "Zeta" },
    { name: "Alpha" },
    { name: "Mitte" },
  ]);
  assert.deepEqual(
    sortiert.map((d) => d.name),
    ["Alpha", "Mitte", "Zeta"],
  );
});
