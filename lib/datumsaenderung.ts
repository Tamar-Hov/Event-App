/**
 * F-009: Datum eines Events ändern (BR5).
 *
 * BR5: Bei einer Datumsänderung werden nur die rechnerischen Fristen
 * automatisch angepasst (Restzahlung, Cutoff-Datum, "X Tage vor Event").
 * Alles andere bleibt unangetastet und wird nur als Hinweis gezeigt.
 * Es wird keine Nachricht nach außen gesendet, die Inhaberin kontaktiert die
 * Dienstleister selbst.
 */

import { berechneFaelligkeit } from "@/lib/aufgaben";
import { pruefeBuchungsfrist } from "@/lib/buchungen";
import { berechneRestzahlungFaelligkeit } from "@/lib/zahlungen";

export const HINWEIS_KEINE_NACHRICHT =
  "Es wird keine Nachricht nach außen gesendet. Die Inhaberin informiert die Dienstleister selbst.";

export type Fristverschiebung = {
  bezeichnung: string;
  alt: Date;
  neu: Date;
};

export type Datumsauswirkung = {
  alt: Date;
  neu: Date;
  /** Rechnerische Fristen, die automatisch mitverschoben werden. */
  verschiebungen: Fristverschiebung[];
  /** Was unverändert bleibt oder beachtet werden muss. */
  hinweise: string[];
};

export type AuswirkungAufgabe = {
  titel: string;
  tageVorEvent: number | null;
  faelligkeit: Date | null;
};

export type AuswirkungZahlung = {
  zahlungsart: string;
};

/**
 * Ermittelt, was sich bei einer Datumsänderung ändert (BR5). Rein rechnerisch
 * aus altem und neuem Eventdatum, ohne Datenbank.
 */
export function ermittleDatumsauswirkung(params: {
  eventdatumAlt: Date;
  eventdatumNeu: Date;
  aufgaben: AuswirkungAufgabe[];
  zahlungen: AuswirkungZahlung[];
}): Datumsauswirkung {
  const { eventdatumAlt, eventdatumNeu, aufgaben, zahlungen } = params;

  const verschiebungen: Fristverschiebung[] = [];

  // Restzahlung: 14 Tage vor dem Event (BR1).
  if (zahlungen.some((z) => z.zahlungsart === "Restzahlung")) {
    verschiebungen.push({
      bezeichnung: "Restzahlung fällig",
      alt: berechneRestzahlungFaelligkeit(eventdatumAlt),
      neu: berechneRestzahlungFaelligkeit(eventdatumNeu),
    });
  }

  // Cutoff: schriftliche Bestätigung 21 Tage vor dem Event (BR2).
  verschiebungen.push({
    bezeichnung: "Bestätigungs-Cutoff",
    alt: pruefeBuchungsfrist(eventdatumAlt, []).frist,
    neu: pruefeBuchungsfrist(eventdatumNeu, []).frist,
  });

  // "X Tage vor Event"-Termine (BR5).
  for (const aufgabe of aufgaben) {
    if (aufgabe.tageVorEvent === null) continue;
    verschiebungen.push({
      bezeichnung: `„${aufgabe.titel}“ (${aufgabe.tageVorEvent} Tage vor Event)`,
      alt: berechneFaelligkeit(eventdatumAlt, aufgabe.tageVorEvent),
      neu: berechneFaelligkeit(eventdatumNeu, aufgabe.tageVorEvent),
    });
  }

  const hinweise: string[] = [];
  if (aufgaben.some((a) => a.tageVorEvent === null && a.faelligkeit !== null)) {
    hinweise.push("Feste Termine bleiben unverändert.");
  }
  if (zahlungen.some((z) => z.zahlungsart !== "Restzahlung")) {
    hinweise.push(
      "Anzahlung, Schlussrechnung und Dienstleisterrechnung bleiben unverändert.",
    );
  }
  hinweise.push(HINWEIS_KEINE_NACHRICHT);

  return { alt: eventdatumAlt, neu: eventdatumNeu, verschiebungen, hinweise };
}
