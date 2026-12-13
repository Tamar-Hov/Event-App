/**
 * F-007: Dienstleister-Stammdaten pflegen.
 *
 * Kontakt, Gewerke, Bewertung, Notiz sowie Zahlungs- und Stornobedingungen
 * je Dienstleister. Die Stornobedingungen sind die Daten-Grundlage fuer BR4;
 * der eigentliche Storno-Ablauf ist F-010.
 */

import { GEWERKE } from "@/lib/buchungen";
import { sortiereGewerke, validateGewerkName } from "@/lib/gewerke";

export const BEWERTUNG_MIN = 1;
export const BEWERTUNG_MAX = 5;

export const BEWERTUNG_LABEL: Record<number, string> = {
  1: "1 Stern",
  2: "2 Sterne",
  3: "3 Sterne",
  4: "4 Sterne",
  5: "5 Sterne",
};

export type DienstleisterInput = {
  name: string;
  kontakt: string;
  /** Kommasepariert, so wie das Formular die Mehrfachauswahl liefert. */
  gewerke: string;
  bewertung: string;
  notiz: string;
  zahlungsbedingungen: string;
  stornobedingungen: string;
};

export type DienstleisterFieldErrors = Partial<
  Record<keyof DienstleisterInput, string>
>;

export type ParsedDienstleister = {
  name: string;
  kontakt: string | null;
  gewerke: string | null;
  bewertung: number | null;
  notiz: string | null;
  zahlungsbedingungen: string | null;
  stornobedingungen: string | null;
};

export const EMPTY_DIENSTLEISTER_INPUT: DienstleisterInput = {
  name: "",
  kontakt: "",
  gewerke: "",
  bewertung: "",
  notiz: "",
  zahlungsbedingungen: "",
  stornobedingungen: "",
};

function rohTeile(raw: string): string[] {
  return raw
    .split(",")
    .map((teil) => teil.trim())
    .filter(Boolean);
}

/**
 * Zerlegt die kommaseparierte Gewerkeliste: Standard-Gewerke zuerst, eigene
 * danach, ohne Dubletten. Eigene Gewerke sind erlaubt (offenes Vokabular).
 */
export function parseGewerke(raw: string): string[] {
  return sortiereGewerke(rohTeile(raw), GEWERKE);
}

/** Serialisiert eine Gewerkeliste fuer das Datenfeld. */
export function serialisiereGewerke(gewerke: string[]): string {
  return sortiereGewerke(gewerke, GEWERKE).join(", ");
}

/** Liefert die Gewerke eines Dienstleisters als Liste. */
export function gewerkeListe(raw: string | null): string[] {
  return raw ? parseGewerke(raw) : [];
}

export function validateDienstleisterInput(
  input: DienstleisterInput,
):
  | { ok: true; value: ParsedDienstleister }
  | { ok: false; errors: DienstleisterFieldErrors } {
  const errors: DienstleisterFieldErrors = {};

  const name = input.name.trim();
  if (!name) errors.name = "Bitte einen Namen angeben.";
  else if (name.length > 120)
    errors.name = "Der Name ist zu lang (max. 120 Zeichen).";

  const kontakt = input.kontakt.trim();
  if (kontakt.length > 200)
    errors.kontakt = "Der Kontakt ist zu lang (max. 200 Zeichen).";

  const gewerkTeile = rohTeile(input.gewerke);
  for (const gewerk of gewerkTeile) {
    const gewerkFehler = validateGewerkName(gewerk);
    if (gewerkFehler) {
      errors.gewerke = gewerkFehler;
      break;
    }
  }

  let bewertung: number | null = null;
  const rawBewertung = input.bewertung.trim();
  if (rawBewertung) {
    const parsed = Number(rawBewertung);
    if (
      !Number.isInteger(parsed) ||
      parsed < BEWERTUNG_MIN ||
      parsed > BEWERTUNG_MAX
    ) {
      errors.bewertung = `Bitte eine Bewertung von ${BEWERTUNG_MIN} bis ${BEWERTUNG_MAX} wählen.`;
    } else {
      bewertung = parsed;
    }
  }

  const notiz = input.notiz.trim();
  if (notiz.length > 2000)
    errors.notiz = "Die Notiz ist zu lang (max. 2000 Zeichen).";

  const zahlungsbedingungen = input.zahlungsbedingungen.trim();
  if (zahlungsbedingungen.length > 2000)
    errors.zahlungsbedingungen =
      "Die Zahlungsbedingungen sind zu lang (max. 2000 Zeichen).";

  const stornobedingungen = input.stornobedingungen.trim();
  if (stornobedingungen.length > 2000)
    errors.stornobedingungen =
      "Die Stornobedingungen sind zu lang (max. 2000 Zeichen).";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      kontakt: kontakt || null,
      gewerke: parseGewerke(input.gewerke).join(", ") || null,
      bewertung,
      notiz: notiz || null,
      zahlungsbedingungen: zahlungsbedingungen || null,
      stornobedingungen: stornobedingungen || null,
    },
  };
}

export function inputFromFormData(formData: FormData): DienstleisterInput {
  return {
    name: String(formData.get("name") ?? ""),
    kontakt: String(formData.get("kontakt") ?? ""),
    gewerke: formData
      .getAll("gewerke")
      .map((gewerk) => String(gewerk))
      .join(", "),
    bewertung: String(formData.get("bewertung") ?? ""),
    notiz: String(formData.get("notiz") ?? ""),
    zahlungsbedingungen: String(formData.get("zahlungsbedingungen") ?? ""),
    stornobedingungen: String(formData.get("stornobedingungen") ?? ""),
  };
}

/** Alphabetisch nach Name (deutsche Sortierung). */
export function sortiereDienstleister<T extends { name: string }>(
  dienstleister: T[],
): T[] {
  return [...dienstleister].sort((a, b) => a.name.localeCompare(b.name, "de"));
}
