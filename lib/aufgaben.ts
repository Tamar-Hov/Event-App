/**
 * F-004: Aufgaben und Termine je Event.
 *
 * Eine Aufgabe oder ein Termin (Begehung, Briefing, Eventtag) gehoert zu
 * einem Event und hat eine verantwortliche Person (Nutzer). Termine sind
 * fachlich Aufgaben mit art = "Termin".
 *
 * BR5 (Vorbereitung): Faelligkeiten koennen als "X Tage vor Event" gepflegt
 * werden (tageVorEvent). Die konkrete Faelligkeit wird dann aus dem
 * Eventdatum berechnet, damit F-009 sie bei einer Datumsaenderung
 * automatisch nachziehen kann. F-004 berechnet nur, es aendert nichts.
 */

export const NUTZERROLLEN = ["Inhaberin", "Buchhaltung", "Helferin"] as const;
export type Nutzerrolle = (typeof NUTZERROLLEN)[number];

export const NUTZERROLLEN_LABEL: Record<Nutzerrolle, string> = {
  Inhaberin: "Inhaberin",
  Buchhaltung: "Buchhaltung",
  Helferin: "Helferin",
};

export const AUFGABENARTEN = ["Aufgabe", "Termin"] as const;
export type Aufgabenart = (typeof AUFGABENARTEN)[number];

export const AUFGABENSTATUS = ["offen", "erledigt"] as const;
export type Aufgabenstatus = (typeof AUFGABENSTATUS)[number];

export const AUFGABENSTATUS_LABEL: Record<Aufgabenstatus, string> = {
  offen: "Offen",
  erledigt: "Erledigt",
};

/** Position in der Reihenfolge offen → erledigt. */
export function aufgabenstatusIndex(status: Aufgabenstatus): number {
  return AUFGABENSTATUS.indexOf(status);
}

/** Der aktuelle Status und alle spaeteren – kein Rueckschritt. */
export function erlaubteFolgeAufgabenstatus(
  aktuell: Aufgabenstatus,
): Aufgabenstatus[] {
  const index = aufgabenstatusIndex(aktuell);
  return index < 0 ? [...AUFGABENSTATUS] : AUFGABENSTATUS.slice(index);
}

/** true, wenn "nach" vor "von" liegt, also ein Rueckschritt waere. */
export function istAufgabenstatusRueckschritt(
  von: Aufgabenstatus,
  nach: Aufgabenstatus,
): boolean {
  return aufgabenstatusIndex(nach) < aufgabenstatusIndex(von);
}

/** Vorwarnfenster: so viele Tage vor der Faelligkeit gilt "bald". */
export const BALD_TAGE = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** BR5: konkretes Datum "tageVorEvent" Tage vor dem Eventdatum. */
export function berechneFaelligkeit(
  eventdatum: Date,
  tageVorEvent: number,
): Date {
  return new Date(startOfDay(eventdatum).getTime() - tageVorEvent * DAY_MS);
}

export type FristZustand = "erledigt" | "offen" | "bald" | "ueberfaellig";

export type FristPruefung = {
  zustand: FristZustand;
  faelligkeit: Date | null;
  tageBisFaelligkeit: number | null;
};

/**
 * Zustand einer Aufgabe relativ zu heute. Erledigte Aufgaben sind immer
 * "erledigt", Aufgaben ohne Datum "offen". Sonst gilt: vergangenes Datum
 * "ueberfaellig", innerhalb von BALD_TAGE "bald", sonst "offen".
 */
export function pruefeFrist(
  aufgabe: { faelligkeit: Date | null; status: Aufgabenstatus | string },
  jetzt: Date = new Date(),
): FristPruefung {
  if (aufgabe.status === "erledigt") {
    return { zustand: "erledigt", faelligkeit: null, tageBisFaelligkeit: null };
  }
  if (!aufgabe.faelligkeit) {
    return { zustand: "offen", faelligkeit: null, tageBisFaelligkeit: null };
  }

  const faelligkeit = startOfDay(aufgabe.faelligkeit);
  const heute = startOfDay(jetzt);
  const tageBisFaelligkeit = Math.round(
    (faelligkeit.getTime() - heute.getTime()) / DAY_MS,
  );

  let zustand: FristZustand;
  if (tageBisFaelligkeit < 0) zustand = "ueberfaellig";
  else if (tageBisFaelligkeit <= BALD_TAGE) zustand = "bald";
  else zustand = "offen";

  return { zustand, faelligkeit, tageBisFaelligkeit };
}

export type AufgabeInput = {
  titel: string;
  art: string;
  faelligkeit: string;
  tageVorEvent: string;
  verantwortlichNr: string;
  verantwortlichName: string;
  verantwortlichRolle: string;
  status: string;
};

export type AufgabeFieldErrors = Partial<Record<keyof AufgabeInput, string>>;

export type ParsedAufgabe = {
  titel: string;
  art: Aufgabenart;
  faelligkeit: Date | null;
  tageVorEvent: number | null;
  status: Aufgabenstatus;
  verantwortlichNr: number | null;
  verantwortlichName: string;
  verantwortlichRolle: Nutzerrolle | null;
};

export const EMPTY_AUFGABE_INPUT: AufgabeInput = {
  titel: "",
  art: "Aufgabe",
  faelligkeit: "",
  tageVorEvent: "",
  verantwortlichNr: "",
  verantwortlichName: "",
  verantwortlichRolle: "",
  status: "offen",
};

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized === "") return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Faelligkeit entweder als festes Datum oder als "X Tage vor Event".
 * Beides gleichzeitig ist nicht erlaubt; das Datum hat Vorrang, wenn kein
 * Tage-Wert gesetzt ist.
 */
export function validateAufgabeInput(
  input: AufgabeInput,
): { ok: true; value: ParsedAufgabe } | { ok: false; errors: AufgabeFieldErrors } {
  const errors: AufgabeFieldErrors = {};

  const titel = input.titel.trim();
  if (!titel) errors.titel = "Bitte einen Titel angeben.";
  else if (titel.length > 160)
    errors.titel = "Der Titel ist zu lang (max. 160 Zeichen).";

  if (!AUFGABENARTEN.includes(input.art as Aufgabenart))
    errors.art = "Bitte Aufgabe oder Termin wählen.";

  if (!AUFGABENSTATUS.includes(input.status as Aufgabenstatus))
    errors.status = "Bitte einen Status wählen.";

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

  let tageVorEvent: number | null = null;
  const rawTage = input.tageVorEvent.trim();
  if (rawTage) {
    const parsed = parseNumber(rawTage);
    if (parsed === null || !Number.isInteger(parsed) || parsed < 0) {
      errors.tageVorEvent = "Bitte eine ganze Zahl ab 0 angeben.";
    } else {
      tageVorEvent = parsed;
    }
  }

  if (faelligkeit && tageVorEvent !== null) {
    errors.faelligkeit =
      "Bitte entweder ein Datum oder „X Tage vor Event“ angeben, nicht beides.";
  }

  let verantwortlichNr: number | null = null;
  const rawNr = input.verantwortlichNr.trim();
  const verantwortlichName = input.verantwortlichName.trim();
  if (rawNr) {
    const parsed = Number(rawNr);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      errors.verantwortlichNr = "Bitte eine gültige Person wählen.";
    } else {
      verantwortlichNr = parsed;
    }
  } else if (verantwortlichName) {
    if (verantwortlichName.length > 120) {
      errors.verantwortlichName = "Der Name ist zu lang (max. 120 Zeichen).";
    } else if (!NUTZERROLLEN.includes(input.verantwortlichRolle as Nutzerrolle)) {
      errors.verantwortlichRolle = "Bitte eine Rolle wählen.";
    }
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      titel,
      art: input.art as Aufgabenart,
      faelligkeit,
      tageVorEvent,
      status: input.status as Aufgabenstatus,
      verantwortlichNr,
      verantwortlichName,
      verantwortlichRolle:
        verantwortlichNr === null && verantwortlichName
          ? (input.verantwortlichRolle as Nutzerrolle)
          : null,
    },
  };
}

export function inputFromFormData(formData: FormData): AufgabeInput {
  return {
    titel: String(formData.get("titel") ?? ""),
    art: String(formData.get("art") ?? ""),
    faelligkeit: String(formData.get("faelligkeit") ?? ""),
    tageVorEvent: String(formData.get("tageVorEvent") ?? ""),
    verantwortlichNr: String(formData.get("verantwortlichNr") ?? ""),
    verantwortlichName: String(formData.get("verantwortlichName") ?? ""),
    verantwortlichRolle: String(formData.get("verantwortlichRolle") ?? ""),
    status: String(formData.get("status") ?? ""),
  };
}

export type SortierbareAufgabe = {
  status: Aufgabenstatus | string;
  faelligkeit: Date | null;
  [key: string]: unknown;
};

/** Offene zuerst, dann nach Faelligkeit; Aufgaben ohne Datum zuletzt. */
export function sortiereAufgaben<T extends SortierbareAufgabe>(aufgaben: T[]): T[] {
  return [...aufgaben].sort((a, b) => {
    const erledigtDiff =
      Number(a.status === "erledigt") - Number(b.status === "erledigt");
    if (erledigtDiff !== 0) return erledigtDiff;

    const aZeit = a.faelligkeit ? a.faelligkeit.getTime() : Infinity;
    const bZeit = b.faelligkeit ? b.faelligkeit.getTime() : Infinity;
    return aZeit - bZeit;
  });
}
