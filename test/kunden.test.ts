import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_KUNDE_INPUT,
  UEBERNAHME_PRUEFPUNKTE,
  inputFromFormData,
  sortiereKunden,
  validateKundeInput,
} from "../lib/kunden.ts";

function input(overrides: Partial<typeof EMPTY_KUNDE_INPUT> = {}) {
  return { ...EMPTY_KUNDE_INPUT, ...overrides };
}

test("Validierung: gültiger Kunde", () => {
  const result = validateKundeInput(
    input({
      name: "Stadt Musterstadt",
      kontakt: "Frau Meier · 0341 1234567",
      wiederkehrend: true,
    }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.name, "Stadt Musterstadt");
  assert.equal(result.value.kontakt, "Frau Meier · 0341 1234567");
  assert.equal(result.value.wiederkehrend, true);
});

test("Validierung: Name ist Pflicht", () => {
  const result = validateKundeInput(input({ name: "   " }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.name);
});

test("Validierung: zu langer Name wird gemeldet", () => {
  const result = validateKundeInput(input({ name: "x".repeat(121) }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.name);
});

test("Validierung: zu langer Kontakt wird gemeldet", () => {
  const result = validateKundeInput(
    input({ name: "A", kontakt: "x".repeat(201) }),
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.kontakt);
});

test("Validierung: wiederkehrend ist standardmäßig false", () => {
  const result = validateKundeInput(input({ name: "Neukunde" }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.wiederkehrend, false);
});

test("Leerer Kontakt wird zu null", () => {
  const result = validateKundeInput(input({ name: "Nur Name" }));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.kontakt, null);
});

test("inputFromFormData: Häkchen setzt wiederkehrend", () => {
  const fd = new FormData();
  fd.set("name", "Stadt Musterstadt");
  fd.set("kontakt", "0341 1234567");
  fd.set("wiederkehrend", "on");
  const parsed = inputFromFormData(fd);
  assert.equal(parsed.name, "Stadt Musterstadt");
  assert.equal(parsed.kontakt, "0341 1234567");
  assert.equal(parsed.wiederkehrend, true);

  const ohneHaken = new FormData();
  ohneHaken.set("name", "Neukunde");
  assert.equal(inputFromFormData(ohneHaken).wiederkehrend, false);
});

test("Übernahme-Prüfpunkte: Kontakt, Preise, Verfügbarkeit (SPEC Priorität 6)", () => {
  assert.deepEqual([...UEBERNAHME_PRUEFPUNKTE], [
    "Kontakt",
    "Preise",
    "Verfügbarkeit",
  ]);
});

test("sortiereKunden: alphabetisch nach Name", () => {
  const sortiert = sortiereKunden([
    { name: "Zeta GmbH" },
    { name: "Alpha AG" },
    { name: "Mitte e.V." },
  ]);
  assert.deepEqual(
    sortiert.map((k) => k.name),
    ["Alpha AG", "Mitte e.V.", "Zeta GmbH"],
  );
});
