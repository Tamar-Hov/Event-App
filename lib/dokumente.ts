/**
 * F-006: Verträge und Rechnungen am Event (BR1).
 *
 * Belege (Vertrag, Angebot, Bestätigung, Rechnung) werden je Event abgelegt,
 * entweder digital oder als physisches Original mit Ablageort. Eine Rechnung
 * gilt als offen, solange ihre Buchung noch nicht "bezahlt" ist; eine Rechnung
 * ohne Buchung ist "ohne Zuordnung" und wird nicht mitgezählt.
 *
 * Wichtige Festlegungen (siehe docs/decisions.md):
 * - BR1 zeigt sich in den Belegen: Bestätigung zur verbindlichen Buchung,
 *   Rechnungen zu Anzahlung/Restzahlung/Dienstleisterrechnung.
 * - Bei physischer Ablage ist der Ablageort Pflicht (Hinweis auf das Original).
 */

export const DOKUMENTARTEN = [
  "Vertrag",
  "Angebot",
  "Bestaetigung",
  "Rechnung",
] as const;
export type Dokumentart = (typeof DOKUMENTARTEN)[number];

export const DOKUMENTART_LABEL: Record<Dokumentart, string> = {
  Vertrag: "Vertrag",
  Angebot: "Angebot",
  Bestaetigung: "Bestätigung",
  Rechnung: "Rechnung",
};

export const ABLAGEARTEN = ["digital", "physisch"] as const;
export type Ablageart = (typeof ABLAGEARTEN)[number];

export const ABLAGEART_LABEL: Record<Ablageart, string> = {
  digital: "Digital",
  physisch: "Physisch",
};

export type DokumentInput = {
  buchungNr: string;
  bezeichnung: string;
  dokumentart: string;
  ablageart: string;
  ablageort: string;
};

export type DokumentFieldErrors = Partial<Record<keyof DokumentInput, string>>;

export type ParsedDokument = {
  buchungNr: number | null;
  bezeichnung: string;
  dokumentart: Dokumentart;
  ablageart: Ablageart;
  ablageort: string | null;
};

export const EMPTY_DOKUMENT_INPUT: DokumentInput = {
  buchungNr: "",
  bezeichnung: "",
  dokumentart: "Vertrag",
  ablageart: "digital",
  ablageort: "",
};

export function validateDokumentInput(
  input: DokumentInput,
):
  | { ok: true; value: ParsedDokument }
  | { ok: false; errors: DokumentFieldErrors } {
  const errors: DokumentFieldErrors = {};

  const bezeichnung = input.bezeichnung.trim();
  if (!bezeichnung) errors.bezeichnung = "Bitte eine Bezeichnung angeben.";
  else if (bezeichnung.length > 160)
    errors.bezeichnung = "Die Bezeichnung ist zu lang (max. 160 Zeichen).";

  if (!DOKUMENTARTEN.includes(input.dokumentart as Dokumentart))
    errors.dokumentart = "Bitte eine Dokumentart wählen.";

  if (!ABLAGEARTEN.includes(input.ablageart as Ablageart))
    errors.ablageart = "Bitte eine Ablageart wählen.";

  const ablageort = input.ablageort.trim();
  if (input.ablageart === "physisch" && !ablageort)
    errors.ablageort =
      "Bitte den Ablageort des physischen Originals angeben.";
  else if (ablageort.length > 200)
    errors.ablageort = "Der Ablageort ist zu lang (max. 200 Zeichen).";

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

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      buchungNr,
      bezeichnung,
      dokumentart: input.dokumentart as Dokumentart,
      ablageart: input.ablageart as Ablageart,
      ablageort: ablageort || null,
    },
  };
}

export function inputFromFormData(formData: FormData): DokumentInput {
  return {
    buchungNr: String(formData.get("buchungNr") ?? ""),
    bezeichnung: String(formData.get("bezeichnung") ?? ""),
    dokumentart: String(formData.get("dokumentart") ?? ""),
    ablageart: String(formData.get("ablageart") ?? ""),
    ablageort: String(formData.get("ablageort") ?? ""),
  };
}

/** true, wenn das Dokument als physisches Original vorliegt. */
export function istPhysischesOriginal(dok: {
  ablageart: string;
}): boolean {
  return dok.ablageart === "physisch";
}

/**
 * Kurzer Hinweis auf das physische Original, sonst null. Die Inhaberin soll
 * sehen, dass ein Papier-Original existiert (der Ablageort steht daneben).
 */
export function originalHinweis(dok: { ablageart: string }): string | null {
  return istPhysischesOriginal(dok) ? "Original physisch" : null;
}

export type OffeneRechnungInput = {
  dokumentart: string;
  buchungNr: number | null;
  buchungStatus: string | null;
};

/**
 * Eine Rechnung ist offen, wenn sie mit einer Buchung verknüpft ist und diese
 * noch nicht "bezahlt" ist. Rechnungen ohne Buchung sind "ohne Zuordnung" und
 * zählen nicht als offen (kein ableitbarer Zahlungsstand).
 */
export function istRechnungOffen(dok: OffeneRechnungInput): boolean {
  if (dok.dokumentart !== "Rechnung") return false;
  if (dok.buchungNr === null) return false;
  return dok.buchungStatus !== "bezahlt";
}

export function zaehleOffeneRechnungen(
  dokumente: OffeneRechnungInput[],
): number {
  return dokumente.filter(istRechnungOffen).length;
}

const DOKUMENTART_REIHENFOLGE: Record<string, number> = {
  Vertrag: 0,
  Angebot: 1,
  Bestaetigung: 2,
  Rechnung: 3,
};

export function sortiereDokumente<
  T extends { dokumentart: string; bezeichnung: string },
>(dokumente: T[]): T[] {
  return [...dokumente].sort((a, b) => {
    const rangA = DOKUMENTART_REIHENFOLGE[a.dokumentart] ?? 99;
    const rangB = DOKUMENTART_REIHENFOLGE[b.dokumentart] ?? 99;
    if (rangA !== rangB) return rangA - rangB;
    return a.bezeichnung.localeCompare(b.bezeichnung, "de");
  });
}
