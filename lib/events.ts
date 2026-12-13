export const EVENTTYPEN = [
  "Tagung",
  "Weihnachtsfeier",
  "Kickoff",
  "Produktlaunch",
  "Hochzeit",
  "Stadtfest",
] as const;

export type Eventtyp = (typeof EVENTTYPEN)[number];

export const EVENTTYP_LABEL: Record<Eventtyp, string> = {
  Tagung: "Tagung",
  Weihnachtsfeier: "Weihnachtsfeier",
  Kickoff: "Kick-off",
  Produktlaunch: "Produktlaunch",
  Hochzeit: "Hochzeit",
  Stadtfest: "Stadtfest",
};

export const EVENTSTATUS = [
  "Anfrage",
  "Planung",
  "Bestaetigt",
  "Live",
  "Abgeschlossen",
] as const;

export type Eventstatus = (typeof EVENTSTATUS)[number];

export const EVENTSTATUS_LABEL: Record<Eventstatus, string> = {
  Anfrage: "Anfrage",
  Planung: "Planung",
  Bestaetigt: "Bestätigt",
  Live: "Live",
  Abgeschlossen: "Abgeschlossen",
};

export type EventInput = {
  kundeNr: string;
  kundeName: string;
  kundeKontakt: string;
  kundeWiederkehrend: boolean;
  bezeichnung: string;
  eventtyp: string;
  eventdatum: string;
  gaestezahl: string;
  gesamtbudget: string;
  status: string;
};

export type EventFieldErrors = Partial<Record<keyof EventInput, string>>;

export type ParsedEvent = {
  kundeNr: number | null;
  kundeName: string;
  kundeKontakt: string | null;
  kundeWiederkehrend: boolean;
  bezeichnung: string;
  eventtyp: Eventtyp;
  eventdatum: Date;
  gaestezahl: number;
  gesamtbudget: number;
  status: Eventstatus;
};

export const EMPTY_EVENT_INPUT: EventInput = {
  kundeNr: "",
  kundeName: "",
  kundeKontakt: "",
  kundeWiederkehrend: false,
  bezeichnung: "",
  eventtyp: "",
  eventdatum: "",
  gaestezahl: "0",
  gesamtbudget: "0",
  status: "Anfrage",
};

function parseNumber(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (normalized === "") return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateEventInput(
  input: EventInput,
): { ok: true; value: ParsedEvent } | { ok: false; errors: EventFieldErrors } {
  const errors: EventFieldErrors = {};

  // Kunde: entweder ein vorhandener Kunde (kundeNr) oder ein neuer Name.
  let kundeNr: number | null = null;
  const rawKundeNr = input.kundeNr.trim();
  const kundeName = input.kundeName.trim();
  if (rawKundeNr) {
    const parsed = Number(rawKundeNr);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      errors.kundeNr = "Bitte einen gültigen Kunden wählen.";
    } else {
      kundeNr = parsed;
    }
  } else if (!kundeName) {
    errors.kundeName = "Bitte einen Kunden wählen oder anlegen.";
  } else if (kundeName.length > 120) {
    errors.kundeName = "Der Name ist zu lang (max. 120 Zeichen).";
  }

  const bezeichnung = input.bezeichnung.trim();
  if (!bezeichnung) errors.bezeichnung = "Bitte eine Bezeichnung angeben.";
  if (bezeichnung.length > 160)
    errors.bezeichnung = "Die Bezeichnung ist zu lang (max. 160 Zeichen).";

  if (!EVENTTYPEN.includes(input.eventtyp as Eventtyp))
    errors.eventtyp = "Bitte einen Eventtyp wählen.";

  const rawDate = input.eventdatum.trim();
  let eventdatum: Date | null = null;
  if (!rawDate) {
    errors.eventdatum = "Bitte ein Datum angeben.";
  } else {
    const parsed = new Date(`${rawDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
      errors.eventdatum = "Bitte ein gültiges Datum angeben.";
    } else {
      eventdatum = parsed;
    }
  }

  const gaestezahl = parseNumber(input.gaestezahl);
  if (gaestezahl === null) {
    errors.gaestezahl = "Bitte eine Gästezahl angeben.";
  } else if (!Number.isInteger(gaestezahl) || gaestezahl < 0) {
    errors.gaestezahl = "Die Gästezahl muss eine ganze Zahl ab 0 sein.";
  }

  const gesamtbudget = parseNumber(input.gesamtbudget);
  if (gesamtbudget === null) {
    errors.gesamtbudget = "Bitte ein Budget angeben.";
  } else if (gesamtbudget < 0) {
    errors.gesamtbudget = "Das Budget darf nicht negativ sein.";
  }

  if (!EVENTSTATUS.includes(input.status as Eventstatus))
    errors.status = "Bitte einen Status wählen.";

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      kundeNr,
      kundeName,
      kundeKontakt: input.kundeKontakt.trim() || null,
      kundeWiederkehrend: input.kundeWiederkehrend,
      bezeichnung,
      eventtyp: input.eventtyp as Eventtyp,
      eventdatum: eventdatum as Date,
      gaestezahl: gaestezahl as number,
      gesamtbudget: gesamtbudget as number,
      status: input.status as Eventstatus,
    },
  };
}

export function isRunning(status: Eventstatus): boolean {
  return status !== "Abgeschlossen";
}

/** Position in der Reihenfolge Anfrage → Planung → Bestätigt → Live → Abgeschlossen. */
export function statusIndex(status: Eventstatus): number {
  return EVENTSTATUS.indexOf(status);
}

/**
 * Der aktuelle Status und alle spaeteren. Ein Rueckschritt auf einen
 * frueheren Status ist nicht erlaubt.
 */
export function erlaubteFolgestatus(aktuell: Eventstatus): Eventstatus[] {
  const index = statusIndex(aktuell);
  return index < 0 ? [...EVENTSTATUS] : EVENTSTATUS.slice(index);
}

/** true, wenn "nach" vor "von" liegt, also ein Rueckschritt waere. */
export function istStatusRueckschritt(
  von: Eventstatus,
  nach: Eventstatus,
): boolean {
  return statusIndex(nach) < statusIndex(von);
}

export type EventOverviewItem = {
  eventNr: number;
  status: Eventstatus;
  eventdatum: Date;
  [key: string]: unknown;
};

export function sortForOverview<T extends EventOverviewItem>(events: T[]): T[] {
  return [...events].sort((a, b) => {
    const runningDiff = Number(isRunning(b.status)) - Number(isRunning(a.status));
    if (runningDiff !== 0) return runningDiff;
    return a.eventdatum.getTime() - b.eventdatum.getTime();
  });
}

export function inputFromFormData(formData: FormData): EventInput {
  return {
    kundeNr: String(formData.get("kundeNr") ?? ""),
    kundeName: String(formData.get("kundeName") ?? ""),
    kundeKontakt: String(formData.get("kundeKontakt") ?? ""),
    kundeWiederkehrend: formData.get("kundeWiederkehrend") === "on",
    bezeichnung: String(formData.get("bezeichnung") ?? ""),
    eventtyp: String(formData.get("eventtyp") ?? ""),
    eventdatum: String(formData.get("eventdatum") ?? ""),
    gaestezahl: String(formData.get("gaestezahl") ?? ""),
    gesamtbudget: String(formData.get("gesamtbudget") ?? ""),
    status: String(formData.get("status") ?? ""),
  };
}
