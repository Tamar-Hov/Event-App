/**
 * F-005: Anzahlung und Restzahlungen je Event (BR1).
 *
 * BR1: Anzahlung 30 % nach Bestätigung, ohne Anzahlung keine verbindliche
 * Buchung von Dienstleistern, Restzahlung 14 Tage vor dem Event.
 *
 * Wichtige Festlegungen (siehe docs/decisions.md):
 * - Basis der Anzahlung ist das gesamtbudget des Events (Kundenzahlung).
 * - Restzahlung = gesamtbudget - Anzahlung, fällig 14 Tage vor dem Event.
 * - Ab Buchungsstatus "zugesagt" wird die fehlende Anzahlung nur als
 *   Warnung gezeigt, die bewusst bestätigt werden muss. Hart gesperrt wird
 *   nur das Budget ab 100 % (BR3).
 * - Eine Buchung ist "bezahlt", wenn sie mindestens eine ausgehende Zahlung
 *   hat und alle ihre ausgehenden Zahlungen bezahlt sind.
 */

import type { Buchungsstatus } from "@/lib/buchungen";

export const ZAHLUNGSRICHTUNGEN = ["eingehend", "ausgehend"] as const;
export type Zahlungsrichtung = (typeof ZAHLUNGSRICHTUNGEN)[number];

export const ZAHLUNGSRICHTUNG_LABEL: Record<Zahlungsrichtung, string> = {
  eingehend: "Eingehend (vom Kunden)",
  ausgehend: "Ausgehend (an Dienstleister)",
};

export const ZAHLUNGSARTEN = [
  "Anzahlung",
  "Restzahlung",
  "Schlussrechnung",
  "Dienstleisterrechnung",
] as const;
export type Zahlungsart = (typeof ZAHLUNGSARTEN)[number];

export const ZAHLUNGSART_LABEL: Record<Zahlungsart, string> = {
  Anzahlung: "Anzahlung",
  Restzahlung: "Restzahlung",
  Schlussrechnung: "Schlussrechnung",
  Dienstleisterrechnung: "Dienstleisterrechnung",
};

export const ZAHLUNGSSTATUS = ["offen", "bezahlt"] as const;
export type Zahlungsstatus = (typeof ZAHLUNGSSTATUS)[number];

export const ZAHLUNGSSTATUS_LABEL: Record<Zahlungsstatus, string> = {
  offen: "Offen",
  bezahlt: "Bezahlt",
};

/** Position in der Reihenfolge offen → bezahlt. */
export function zahlungsstatusIndex(status: Zahlungsstatus): number {
  return ZAHLUNGSSTATUS.indexOf(status);
}

/** Der aktuelle Status und alle spaeteren – kein Rueckschritt. */
export function erlaubteFolgeZahlungsstatus(
  aktuell: Zahlungsstatus,
): Zahlungsstatus[] {
  const index = zahlungsstatusIndex(aktuell);
  return index < 0 ? [...ZAHLUNGSSTATUS] : ZAHLUNGSSTATUS.slice(index);
}

/** true, wenn "nach" vor "von" liegt, also ein Rueckschritt waere. */
export function istZahlungsstatusRueckschritt(
  von: Zahlungsstatus,
  nach: Zahlungsstatus,
): boolean {
  return zahlungsstatusIndex(nach) < zahlungsstatusIndex(von);
}

/** BR1: Anteil der Anzahlung am geplanten Budget. */
export const ANZAHLUNG_PROZENT = 30;
/** BR1: Die Restzahlung ist so viele Tage vor dem Event fällig. */
export const RESTZAHLUNG_TAGE_VOR_EVENT = 14;
/** Vorwarnfenster: so viele Tage vor Fälligkeit gilt "bald". */
export const BALD_TAGE = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function runde(value: number, stellen = 2): number {
  const faktor = 10 ** stellen;
  return Math.round(value * faktor) / faktor;
}

/** BR1: 30 % Anzahlung auf das geplante Budget. */
export function berechneAnzahlung(gesamtbudget: number): number {
  return runde((gesamtbudget * ANZAHLUNG_PROZENT) / 100);
}

/** BR1: Restzahlung = geplantes Budget minus Anzahlung. */
export function berechneRestzahlung(gesamtbudget: number): number {
  return runde(gesamtbudget - berechneAnzahlung(gesamtbudget));
}

/** BR1: Fälligkeit der Restzahlung, 14 Tage vor dem Event. */
export function berechneRestzahlungFaelligkeit(eventdatum: Date): Date {
  return new Date(
    startOfDay(eventdatum).getTime() - RESTZAHLUNG_TAGE_VOR_EVENT * DAY_MS,
  );
}

export type ZahlungsfristZustand = "bezahlt" | "offen" | "bald" | "ueberfaellig";

export type ZahlungsfristPruefung = {
  zustand: ZahlungsfristZustand;
  faelligkeit: Date | null;
  tageBisFaelligkeit: number | null;
};

/**
 * Zustand einer Zahlung relativ zu heute. Bezahlte Zahlungen sind immer
 * "bezahlt", Zahlungen ohne Fälligkeit "offen". Sonst gilt: vergangenes
 * Datum "ueberfaellig", innerhalb von BALD_TAGE "bald", sonst "offen".
 */
export function pruefeZahlungsfrist(
  zahlung: { faelligkeit: Date | null; status: Zahlungsstatus | string },
  jetzt: Date = new Date(),
): ZahlungsfristPruefung {
  if (zahlung.status === "bezahlt") {
    return { zustand: "bezahlt", faelligkeit: null, tageBisFaelligkeit: null };
  }
  if (!zahlung.faelligkeit) {
    return { zustand: "offen", faelligkeit: null, tageBisFaelligkeit: null };
  }

  const faelligkeit = startOfDay(zahlung.faelligkeit);
  const heute = startOfDay(jetzt);
  const tageBisFaelligkeit = Math.round(
    (faelligkeit.getTime() - heute.getTime()) / DAY_MS,
  );

  let zustand: ZahlungsfristZustand;
  if (tageBisFaelligkeit < 0) zustand = "ueberfaellig";
  else if (tageBisFaelligkeit <= BALD_TAGE) zustand = "bald";
  else zustand = "offen";

  return { zustand, faelligkeit, tageBisFaelligkeit };
}

/**
 * BR1: Ab Buchungsstatus "zugesagt" braucht eine Buchung die Anzahlung.
 * Nur "angefragt" ist ohne Anzahlung erlaubt. Fehlt die bezahlte Anzahlung,
 * gibt es eine Warnung (kein harter Block).
 */
export function pruefeAnzahlungspflicht(params: {
  buchungsstatus: Buchungsstatus | string;
  anzahlungBezahlt: boolean;
}): { warnung: boolean; grund?: string } {
  if (params.buchungsstatus === "angefragt") return { warnung: false };
  if (params.anzahlungBezahlt) return { warnung: false };
  return {
    warnung: true,
    grund:
      "Für eine verbindliche Buchung (ab „zugesagt“) fehlt die bezahlte Anzahlung von 30 %. Ohne Anzahlung keine verbindliche Buchung.",
  };
}

export type ZahlungInput = {
  buchungNr: string;
  richtung: string;
  zahlungsart: string;
  betrag: string;
  faelligkeit: string;
  status: string;
};

export type ZahlungFieldErrors = Partial<Record<keyof ZahlungInput, string>>;

export type ParsedZahlung = {
  buchungNr: number | null;
  richtung: Zahlungsrichtung;
  zahlungsart: Zahlungsart;
  betrag: number;
  faelligkeit: Date | null;
  status: Zahlungsstatus;
};

export const EMPTY_ZAHUNG_INPUT: ZahlungInput = {
  buchungNr: "",
  richtung: "eingehend",
  zahlungsart: "Anzahlung",
  betrag: "0",
  faelligkeit: "",
  status: "offen",
};

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized === "") return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateZahlungInput(
  input: ZahlungInput,
): { ok: true; value: ParsedZahlung } | { ok: false; errors: ZahlungFieldErrors } {
  const errors: ZahlungFieldErrors = {};

  let buchungNr: number | null = null;
  const rawBuchung = input.buchungNr.trim();
  if (rawBuchung) {
    const parsed = Number(rawBuchung);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      errors.buchungNr = "Bitte eine gültige Buchung wählen.";
    } else {
      buchungNr = parsed;
    }
  }

  if (!ZAHLUNGSRICHTUNGEN.includes(input.richtung as Zahlungsrichtung))
    errors.richtung = "Bitte eine Richtung wählen.";

  if (!ZAHLUNGSARTEN.includes(input.zahlungsart as Zahlungsart))
    errors.zahlungsart = "Bitte eine Zahlungsart wählen.";

  const betrag = parseNumber(input.betrag);
  if (betrag === null) errors.betrag = "Bitte einen Betrag angeben.";
  else if (betrag < 0) errors.betrag = "Der Betrag darf nicht negativ sein.";

  let faelligkeit: Date | null = null;
  const rawDate = input.faelligkeit.trim();
  if (rawDate) {
    const parsed = new Date(`${rawDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      errors.faelligkeit = "Bitte ein gültiges Datum angeben.";
    } else {
      faelligkeit = parsed;
    }
  }

  if (!ZAHLUNGSSTATUS.includes(input.status as Zahlungsstatus))
    errors.status = "Bitte einen Status wählen.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      buchungNr,
      richtung: input.richtung as Zahlungsrichtung,
      zahlungsart: input.zahlungsart as Zahlungsart,
      betrag: betrag as number,
      faelligkeit,
      status: input.status as Zahlungsstatus,
    },
  };
}

export function inputFromFormData(formData: FormData): ZahlungInput {
  return {
    buchungNr: String(formData.get("buchungNr") ?? ""),
    richtung: String(formData.get("richtung") ?? ""),
    zahlungsart: String(formData.get("zahlungsart") ?? ""),
    betrag: String(formData.get("betrag") ?? ""),
    faelligkeit: String(formData.get("faelligkeit") ?? ""),
    status: String(formData.get("status") ?? ""),
  };
}

export type BuchungZahlungsstatus = {
  status: string;
};

/**
 * Leitet den Buchungsstatus aus den ausgehenden Zahlungen ab.
 *
 * - Keine ausgehenden Zahlungen: Buchung bleibt unverändert (null).
 * - Mindestens eine ausgehende Zahlung, alle bezahlt: "bezahlt".
 * - Sonst (offene oder neue offene Zahlung): "geleistet".
 */
export function berechneBuchungStatusAusZahlungen(
  zahlungen: BuchungZahlungsstatus[],
): Buchungsstatus | null {
  if (zahlungen.length === 0) return null;
  const alleBezahlt = zahlungen.every((z) => z.status === "bezahlt");
  return alleBezahlt ? "bezahlt" : "geleistet";
}
