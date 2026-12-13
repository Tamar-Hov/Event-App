import { test } from "node:test";
import assert from "node:assert/strict";
import {
  mergeGewerke,
  normalisiereGewerk,
  sortiereGewerke,
  validateGewerkName,
} from "../lib/gewerke.ts";

const STANDARD = ["Catering", "Location", "Technik"];

test("normalisiereGewerk: trimmt und fasst Leerzeichen zusammen", () => {
  assert.equal(normalisiereGewerk("  Feuer  werk "), "Feuer werk");
});

test("validateGewerkName: leer, zu lang und mit Komma sind ungültig", () => {
  assert.ok(validateGewerkName("   "));
  assert.ok(validateGewerkName("x".repeat(61)));
  assert.ok(validateGewerkName("Catering, Technik"));
  assert.equal(validateGewerkName("Feuerwerk"), null);
});

test("sortiereGewerke: Standard zuerst, eigene danach", () => {
  assert.deepEqual(sortiereGewerke(["Feuerwerk", "Catering", "Bühne"], STANDARD), [
    "Catering",
    "Bühne",
    "Feuerwerk",
  ]);
});

test("sortiereGewerke: entfernt Dubletten ohne Rücksicht auf Schreibweise", () => {
  assert.deepEqual(
    sortiereGewerke(["catering", "Catering", "Technik"], STANDARD),
    ["Catering", "Technik"],
  );
});

test("mergeGewerke: Standard plus eigene, eigene alphabetisch", () => {
  assert.deepEqual(mergeGewerke(STANDARD, ["Zauberer", "Bühne"]), [
    "Catering",
    "Location",
    "Technik",
    "Bühne",
    "Zauberer",
  ]);
});

test("mergeGewerke: eigene Dublette zum Standard fällt weg", () => {
  assert.deepEqual(mergeGewerke(STANDARD, ["technik", "Bühne"]), [
    "Catering",
    "Location",
    "Technik",
    "Bühne",
  ]);
});
