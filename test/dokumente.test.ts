import { test } from "node:test";
import assert from "node:assert/strict";
import {
  EMPTY_DOKUMENT_INPUT,
  istPhysischesOriginal,
  istRechnungOffen,
  originalHinweis,
  sortiereDokumente,
  validateDokumentInput,
  zaehleOffeneRechnungen,
} from "../lib/dokumente.ts";

function input(overrides: Record<string, string> = {}) {
  return { ...EMPTY_DOKUMENT_INPUT, ...overrides };
}

test("Validierung: gültiges digitales Dokument", () => {
  const result = validateDokumentInput(
    input({
      bezeichnung: "Angebot Fotograf",
      dokumentart: "Angebot",
      ablageart: "digital",
      ablageort: "/Angebote/foto.pdf",
    }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.bezeichnung, "Angebot Fotograf");
  assert.equal(result.value.dokumentart, "Angebot");
  assert.equal(result.value.ablageart, "digital");
  assert.equal(result.value.ablageort, "/Angebote/foto.pdf");
  assert.equal(result.value.buchungNr, null);
});

test("Validierung: Bezeichnung ist Pflicht", () => {
  const result = validateDokumentInput(input({ bezeichnung: "  " }));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.bezeichnung);
});

test("Validierung: unbekannte Dokumentart und Ablageart werden abgelehnt", () => {
  const result = validateDokumentInput(
    input({ bezeichnung: "X", dokumentart: "Sonstiges", ablageart: "cloud" }),
  );
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.ok(result.errors.dokumentart);
  assert.ok(result.errors.ablageart);
});

test("Validierung: physisches Original braucht einen Ablageort", () => {
  const ohne = validateDokumentInput(
    input({ bezeichnung: "Vertrag", ablageart: "physisch", ablageort: "" }),
  );
  assert.equal(ohne.ok, false);
  if (!ohne.ok) assert.ok(ohne.errors.ablageort);

  const mit = validateDokumentInput(
    input({
      bezeichnung: "Vertrag",
      ablageart: "physisch",
      ablageort: "Ordner 2026, Regal A",
    }),
  );
  assert.equal(mit.ok, true);
});

test("Validierung: digitale Ablage braucht keinen Ablageort", () => {
  const result = validateDokumentInput(
    input({ bezeichnung: "Bestätigung", ablageart: "digital", ablageort: "" }),
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.ablageort, null);
});

test("Validierung: optionale Buchung wird übernommen, ungültige abgelehnt", () => {
  const ok = validateDokumentInput(input({ bezeichnung: "Rechnung", buchungNr: "5" }));
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.value.buchungNr, 5);

  const fehler = validateDokumentInput(
    input({ bezeichnung: "Rechnung", buchungNr: "-1" }),
  );
  assert.equal(fehler.ok, false);
  if (!fehler.ok) assert.ok(fehler.errors.buchungNr);
});

test("Hinweis auf physische Originale", () => {
  assert.equal(istPhysischesOriginal({ ablageart: "physisch" }), true);
  assert.equal(istPhysischesOriginal({ ablageart: "digital" }), false);
  assert.equal(originalHinweis({ ablageart: "physisch" }), "Original physisch");
  assert.equal(originalHinweis({ ablageart: "digital" }), null);
});

test("Offene Rechnungen: Rechnung mit noch nicht bezahlter Buchung ist offen", () => {
  const dokumente = [
    { dokumentart: "Rechnung", buchungNr: 1, buchungStatus: "geleistet" },
    { dokumentart: "Rechnung", buchungNr: 2, buchungStatus: "bezahlt" },
    { dokumentart: "Rechnung", buchungNr: null, buchungStatus: null },
    { dokumentart: "Vertrag", buchungNr: 1, buchungStatus: "geleistet" },
  ];
  assert.equal(istRechnungOffen(dokumente[0]), true);
  assert.equal(istRechnungOffen(dokumente[1]), false);
  assert.equal(istRechnungOffen(dokumente[2]), false);
  assert.equal(istRechnungOffen(dokumente[3]), false);
  assert.equal(zaehleOffeneRechnungen(dokumente), 1);
});

test("Sortierung: nach Dokumentart, dann Bezeichnung", () => {
  const sortiert = sortiereDokumente([
    { dokumentart: "Rechnung", bezeichnung: "B" },
    { dokumentart: "Vertrag", bezeichnung: "Z" },
    { dokumentart: "Vertrag", bezeichnung: "A" },
    { dokumentart: "Angebot", bezeichnung: "M" },
  ]);
  assert.deepEqual(
    sortiert.map((d) => `${d.dokumentart}:${d.bezeichnung}`),
    ["Vertrag:A", "Vertrag:Z", "Angebot:M", "Rechnung:B"],
  );
});
