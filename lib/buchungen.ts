import { normalisiereGewerk, validateGewerkName } from "@/lib/gewerke";

export const GEWERKE = [
  "Catering",
  "Location",
  "Fotograf",
  "Musik/DJ",
  "Deko/Blumen",
  "Technik",
  "Personal",
  "Transport",
  "Moderation",
] as const;

export type Gewerk = (typeof GEWERKE)[number];

export const BUCHUNGSSTATUS = [
  "angefragt",
  "zugesagt",
  "schriftlichBestaetigt",
  "geleistet",
  "bezahlt",
] as const;

export type Buchungsstatus = (typeof BUCHUNGSSTATUS)[number];

export const BUCHUNGSSTATUS_LABEL: Record<Buchungsstatus, string> = {
  angefragt: "Angefragt",
  zugesagt: "Zugesagt",
  schriftlichBestaetigt: "Schriftlich bestätigt",
  geleistet: "Geleistet",
  bezahlt: "Bezahlt",
};

/**
 * BR2: Ab "schriftlich bestätigt" gilt ein Dienstleister als verbindlich
 * bestätigt. Eine mündliche Zusage ("zugesagt") zählt noch nicht.
 */
export const BESTAETIGTE_STATUS: readonly Buchungsstatus[] = [
  "schriftlichBestaetigt",
  "geleistet",
  "bezahlt",
];

export function istBestaetigt(status: Buchungsstatus): boolean {
  return BESTAETIGTE_STATUS.includes(status);
}

/** Position in der Reihenfolge angefragt → zugesagt → … → bezahlt. */
export function buchungsstatusIndex(status: Buchungsstatus): number {
  return BUCHUNGSSTATUS.indexOf(status);
}

/**
 * Der aktuelle Buchungsstatus und alle spaeteren. Ein Rueckschritt auf einen
 * frueheren Status ist nicht erlaubt.
 */
export function erlaubteFolgeBuchungsstatus(
  aktuell: Buchungsstatus,
): Buchungsstatus[] {
  const index = buchungsstatusIndex(aktuell);
  return index < 0 ? [...BUCHUNGSSTATUS] : BUCHUNGSSTATUS.slice(index);
}

/** true, wenn "nach" vor "von" liegt, also ein Rueckschritt waere. */
export function istBuchungsstatusRueckschritt(
  von: Buchungsstatus,
  nach: Buchungsstatus,
): boolean {
  return buchungsstatusIndex(nach) < buchungsstatusIndex(von);
}

export type BuchungInput = {
  dienstleisterNr: string;
  dienstleisterName: string;
  dienstleisterKontakt: string;
  gewerk: string;
  vereinbarteLeistung: string;
  vereinbarteMenge: string;
  preis: string;
  status: string;
  istZusatzleistung: boolean;
  kundenFreigabe: boolean;
};

export type BuchungFieldErrors = Partial<Record<keyof BuchungInput, string>>;

export type ParsedBuchung = {
  dienstleisterNr: number | null;
  dienstleisterName: string;
  dienstleisterKontakt: string | null;
  /** Standard-Gewerk oder ein eigenes Gewerk (offenes Vokabular). */
  gewerk: string;
  vereinbarteLeistung: string;
  vereinbarteMenge: string | null;
  preis: number;
  status: Buchungsstatus;
  istZusatzleistung: boolean;
  kundenFreigabe: boolean;
};

export const EMPTY_BUCHUNG_INPUT: BuchungInput = {
  dienstleisterNr: "",
  dienstleisterName: "",
  dienstleisterKontakt: "",
  gewerk: "",
  vereinbarteLeistung: "",
  vereinbarteMenge: "",
  preis: "0",
  status: "angefragt",
  istZusatzleistung: false,
  kundenFreigabe: false,
};

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized === "") return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateBuchungInput(
  input: BuchungInput,
): { ok: true; value: ParsedBuchung } | { ok: false; errors: BuchungFieldErrors } {
  const errors: BuchungFieldErrors = {};

  let dienstleisterNr: number | null = null;
  const rawNr = input.dienstleisterNr.trim();
  const dienstleisterName = input.dienstleisterName.trim();
  if (rawNr) {
    const parsed = Number(rawNr);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      errors.dienstleisterNr = "Bitte einen gültigen Dienstleister wählen.";
    } else {
      dienstleisterNr = parsed;
    }
  } else if (!dienstleisterName) {
    errors.dienstleisterName =
      "Bitte einen Dienstleister wählen oder anlegen.";
  } else if (dienstleisterName.length > 120) {
    errors.dienstleisterName = "Der Name ist zu lang (max. 120 Zeichen).";
  }

  const gewerk = normalisiereGewerk(input.gewerk);
  const gewerkFehler = validateGewerkName(input.gewerk);
  if (gewerkFehler) errors.gewerk = gewerkFehler;

  const vereinbarteLeistung = input.vereinbarteLeistung.trim();
  if (!vereinbarteLeistung)
    errors.vereinbarteLeistung = "Bitte die vereinbarte Leistung angeben.";
  else if (vereinbarteLeistung.length > 200)
    errors.vereinbarteLeistung = "Die Leistung ist zu lang (max. 200 Zeichen).";

  const preis = parseNumber(input.preis);
  if (preis === null) errors.preis = "Bitte einen Preis angeben.";
  else if (preis < 0) errors.preis = "Der Preis darf nicht negativ sein.";

  if (!BUCHUNGSSTATUS.includes(input.status as Buchungsstatus))
    errors.status = "Bitte einen Status wählen.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      dienstleisterNr,
      dienstleisterName,
      dienstleisterKontakt: input.dienstleisterKontakt.trim() || null,
      gewerk,
      vereinbarteLeistung,
      vereinbarteMenge: input.vereinbarteMenge.trim() || null,
      preis: preis as number,
      status: input.status as Buchungsstatus,
      istZusatzleistung: input.istZusatzleistung,
      kundenFreigabe: input.kundenFreigabe,
    },
  };
}

export function inputFromFormData(formData: FormData): BuchungInput {
  return {
    dienstleisterNr: String(formData.get("dienstleisterNr") ?? ""),
    dienstleisterName: String(formData.get("dienstleisterName") ?? ""),
    dienstleisterKontakt: String(formData.get("dienstleisterKontakt") ?? ""),
    gewerk: String(formData.get("gewerk") ?? ""),
    vereinbarteLeistung: String(formData.get("vereinbarteLeistung") ?? ""),
    vereinbarteMenge: String(formData.get("vereinbarteMenge") ?? ""),
    preis: String(formData.get("preis") ?? ""),
    status: String(formData.get("status") ?? ""),
    istZusatzleistung: formData.get("istZusatzleistung") === "on",
    kundenFreigabe: formData.get("kundenFreigabe") === "on",
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** BR2: Frist ist 21 Tage vor dem Eventdatum. */
export const BESTAETIGUNGS_FRIST_TAGE = 21;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export type FristZustand = "erfuellt" | "offen" | "bald" | "ueberfaellig";

export type FristPruefung = {
  zustand: FristZustand;
  frist: Date;
  tageBisFrist: number;
  offene: { buchungNr: number; dienstleisterName: string; status: Buchungsstatus }[];
};

export type FristBuchung = {
  buchungNr: number;
  dienstleisterName: string;
  status: Buchungsstatus;
};

/**
 * Prueft fuer ein Event, ob alle Buchungen rechtzeitig schriftlich bestaetigt
 * sind (BR2). "bald" heisst: Frist in den naechsten 7 Tagen, noch nicht erfuellt.
 */
export function pruefeBuchungsfrist(
  eventdatum: Date,
  buchungen: FristBuchung[],
  jetzt: Date = new Date(),
): FristPruefung {
  const frist = new Date(
    startOfDay(eventdatum).getTime() - BESTAETIGUNGS_FRIST_TAGE * DAY_MS,
  );
  const heute = startOfDay(jetzt);
  const tageBisFrist = Math.round(
    (frist.getTime() - heute.getTime()) / DAY_MS,
  );

  const offene = buchungen
    .filter((b) => !istBestaetigt(b.status))
    .map((b) => ({
      buchungNr: b.buchungNr,
      dienstleisterName: b.dienstleisterName,
      status: b.status,
    }));

  let zustand: FristZustand;
  if (offene.length === 0) zustand = "erfuellt";
  else if (tageBisFrist < 0) zustand = "ueberfaellig";
  else if (tageBisFrist <= 7) zustand = "bald";
  else zustand = "offen";

  return { zustand, frist, tageBisFrist, offene };
}
