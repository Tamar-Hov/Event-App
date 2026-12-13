/**
 * Gewerke als offenes Vokabular.
 *
 * Die Standard-Gewerke aus `lib/buchungen.ts` bleiben die Vorschlagsliste.
 * Dienstleister koennen zusaetzlich eigene Gewerke tragen; diese tauchen dann
 * auch bei Buchungen zur Auswahl auf. Es gibt bewusst keine feste Tabelle –
 * `Dienstleister.gewerke` und `Buchung.gewerk` bleiben Freitext (siehe SPEC).
 */

/** Trimmt und fasst mehrfache Leerzeichen zusammen. */
export function normalisiereGewerk(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/** Fehlermeldung fuer einen Gewerknamen oder null, wenn er in Ordnung ist. */
export function validateGewerkName(name: string): string | null {
  const normalisiert = normalisiereGewerk(name);
  if (!normalisiert) return "Bitte ein Gewerk angeben.";
  if (normalisiert.length > 60)
    return "Das Gewerk ist zu lang (max. 60 Zeichen).";
  if (normalisiert.includes(","))
    return "Ein Gewerk darf kein Komma enthalten.";
  return null;
}

function schluessel(name: string): string {
  return normalisiereGewerk(name).toLowerCase();
}

/**
 * Sortiert die vorhandenen Gewerke: Standard-Gewerke zuerst (in ihrer
 * Reihenfolge), eigene danach alphabetisch. Dubletten werden ohne Ruecksicht
 * auf Gross-/Kleinschreibung entfernt (die erste Schreibweise gewinnt).
 */
export function sortiereGewerke(
  gewerke: readonly string[],
  standard: readonly string[],
): string[] {
  // Reihenfolge und Schreibweise je Schluessel sammeln (erste Schreibweise).
  const schreibweise = new Map<string, string>();
  const reihenfolge: string[] = [];
  for (const gewerk of gewerke) {
    const normalisiert = normalisiereGewerk(gewerk);
    if (!normalisiert) continue;
    const key = schluessel(normalisiert);
    if (schreibweise.has(key)) continue;
    schreibweise.set(key, normalisiert);
    reihenfolge.push(key);
  }

  // Bei Standard-Gewerken die offizielle Schreibweise bevorzugen.
  const standardIndex = new Map<string, number>();
  standard.forEach((gewerk, index) => {
    const key = schluessel(gewerk);
    standardIndex.set(key, index);
    if (schreibweise.has(key)) schreibweise.set(key, normalisiereGewerk(gewerk));
  });

  return reihenfolge
    .map((key) => ({ key, name: schreibweise.get(key) ?? key }))
    .sort((a, b) => {
      const indexA = standardIndex.get(a.key) ?? Infinity;
      const indexB = standardIndex.get(b.key) ?? Infinity;
      if (indexA !== indexB) return indexA - indexB;
      return a.name.localeCompare(b.name, "de");
    })
    .map((eintrag) => eintrag.name);
}

/** Fuehrt Standard- und eigene Gewerke zu einer Auswahlliste zusammen. */
export function mergeGewerke(
  standard: readonly string[],
  eigene: readonly string[],
): string[] {
  return sortiereGewerke([...standard, ...eigene], standard);
}
