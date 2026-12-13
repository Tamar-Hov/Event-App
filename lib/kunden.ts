/**
 * F-008: Kunden-Stammdaten pflegen.
 *
 * Name, Kontakt und "wiederkehrend" je Kunde. Vor der Übernahme in ein neues
 * Event erinnert das Event-Formular an Kontakt, Preise und Verfügbarkeit
 * (SPEC Priorität 6). Es gibt kein eigenes Datenmodell und keine Migration:
 * `Kunde` hatte alle Felder schon.
 */

export type KundeInput = {
  name: string;
  kontakt: string;
  wiederkehrend: boolean;
};

export type KundeFieldErrors = Partial<Record<keyof KundeInput, string>>;

export type ParsedKunde = {
  name: string;
  kontakt: string | null;
  wiederkehrend: boolean;
};

export const EMPTY_KUNDE_INPUT: KundeInput = {
  name: "",
  kontakt: "",
  wiederkehrend: false,
};

/** Punkte, die vor der Übernahme in ein neues Event zu prüfen sind. */
export const UEBERNAHME_PRUEFPUNKTE = [
  "Kontakt",
  "Preise",
  "Verfügbarkeit",
] as const;

export function validateKundeInput(
  input: KundeInput,
): { ok: true; value: ParsedKunde } | { ok: false; errors: KundeFieldErrors } {
  const errors: KundeFieldErrors = {};

  const name = input.name.trim();
  if (!name) errors.name = "Bitte einen Namen angeben.";
  else if (name.length > 120)
    errors.name = "Der Name ist zu lang (max. 120 Zeichen).";

  const kontakt = input.kontakt.trim();
  if (kontakt.length > 200)
    errors.kontakt = "Der Kontakt ist zu lang (max. 200 Zeichen).";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      kontakt: kontakt || null,
      wiederkehrend: input.wiederkehrend,
    },
  };
}

export function inputFromFormData(formData: FormData): KundeInput {
  return {
    name: String(formData.get("name") ?? ""),
    kontakt: String(formData.get("kontakt") ?? ""),
    wiederkehrend: formData.get("wiederkehrend") === "on",
  };
}

/** Alphabetisch nach Name (deutsche Sortierung). */
export function sortiereKunden<T extends { name: string }>(kunden: T[]): T[] {
  return [...kunden].sort((a, b) => a.name.localeCompare(b.name, "de"));
}
