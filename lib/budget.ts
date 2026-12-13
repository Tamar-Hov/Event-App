/**
 * BR3: Budget je Event ueberwachen.
 *
 * - geplant    = Event.gesamtbudget
 * - verplant   = Summe aller Buchungspreise
 * - ausgegeben = Summe der bereits bezahlten Buchungen
 * - offen      = verplant - ausgegeben
 *
 * Ampel: unter 85 % "ok", ab 85 % "warnung", ab 100 % "sperre".
 * Die Sperre blockiert neue Buchungen, bis die Inhaberin freigibt.
 *
 * Zusatzleistungen: bis einschliesslich 500 Euro summiert pro Event
 * entscheidet die Inhaberin allein, darueber ist die Zustimmung des
 * Kunden noetig.
 */

export const BUDGET_WARNUNG_PROZENT = 85;
export const BUDGET_SPERRE_PROZENT = 100;
export const ZUSATZLEISTUNG_GRENZE = 500;

export type BudgetStatus = "ok" | "warnung" | "sperre";

export type BudgetBuchung = {
  preis: number;
  status: string;
  istZusatzleistung?: boolean;
  kundenFreigabe?: boolean;
};

export type BudgetKennzahlen = {
  geplant: number;
  verplant: number;
  ausgegeben: number;
  offen: number;
  /** verplant / geplant * 100, gerundet auf eine Nachkommastelle. */
  prozent: number;
  status: BudgetStatus;
  freigegeben: boolean;
  /** Neue Buchungen gesperrt (>= 100 % und nicht freigegeben). */
  gesperrt: boolean;
  /** Summe aller Zusatzleistungen des Events. */
  zusatzSumme: number;
  /** true, wenn die 500-Euro-Grenze ueberschritten ist. */
  zusatzUeberschritten: boolean;
  /** true, wenn Kundenzustimmung noetig, aber noch nicht erteilt ist. */
  zusatzKundenfreigabeFehlt: boolean;
};

function runde(value: number, stellen = 2): number {
  const faktor = 10 ** stellen;
  return Math.round(value * faktor) / faktor;
}

export function berechneBudget(event: {
  gesamtbudget: number;
  budgetFreigabe: boolean;
  buchungen: BudgetBuchung[];
}): BudgetKennzahlen {
  const geplant = event.gesamtbudget;
  const verplant = event.buchungen.reduce((sum, b) => sum + b.preis, 0);
  const ausgegeben = event.buchungen
    .filter((b) => b.status === "bezahlt")
    .reduce((sum, b) => sum + b.preis, 0);
  const offen = verplant - ausgegeben;

  const prozent =
    geplant > 0 ? runde((verplant / geplant) * 100, 1) : verplant > 0 ? 100 : 0;

  let status: BudgetStatus = "ok";
  if (prozent >= BUDGET_SPERRE_PROZENT) status = "sperre";
  else if (prozent >= BUDGET_WARNUNG_PROZENT) status = "warnung";

  const gesperrt = status === "sperre" && !event.budgetFreigabe;

  const zusatzleistungen = event.buchungen.filter((b) => b.istZusatzleistung);
  const zusatzSumme = runde(
    zusatzleistungen.reduce((sum, b) => sum + b.preis, 0),
  );
  const zusatzUeberschritten = zusatzSumme > ZUSATZLEISTUNG_GRENZE;
  const zusatzKundenfreigabeFehlt =
    zusatzUeberschritten && zusatzleistungen.some((b) => !b.kundenFreigabe);

  return {
    geplant: runde(geplant),
    verplant: runde(verplant),
    ausgegeben: runde(ausgegeben),
    offen: runde(offen),
    prozent,
    status,
    freigegeben: event.budgetFreigabe,
    gesperrt,
    zusatzSumme,
    zusatzUeberschritten,
    zusatzKundenfreigabeFehlt,
  };
}

/**
 * BR3: Das Budget ist zu 100 % verplant (Sperre erreicht). Erst dann
 * werden Zusatzleistungen relevant und im Buchungs-Formular angeboten.
 */
export function istBudgetVerbraucht(kennzahlen: BudgetKennzahlen): boolean {
  return kennzahlen.status === "sperre";
}

/** Neue Buchung nur erlaubt, wenn das Budget nicht gesperrt ist. */
export function pruefeBudgetNeubuchung(kennzahlen: BudgetKennzahlen): {
  erlaubt: boolean;
  grund?: string;
} {
  if (kennzahlen.gesperrt) {
    return {
      erlaubt: false,
      grund:
        "Das Budget ist zu 100 % verplant. Neue Buchungen sind gesperrt, bis die Inhaberin das Budget freigibt.",
    };
  }
  return { erlaubt: true };
}

/**
 * Prueft eine neue Zusatzleistung gegen die 500-Euro-Grenze pro Event.
 * Liegt die Summe aller Zusatzleistungen danach ueber 500 Euro, ist die
 * Zustimmung des Kunden noetig.
 */
export function pruefeNeueZusatzleistung(params: {
  bisherigeSumme: number;
  preis: number;
  kundenFreigabe: boolean;
}): { neueSumme: number; kundenfreigabeNoetig: boolean; fehler?: string } {
  const neueSumme = runde(params.bisherigeSumme + params.preis);
  const kundenfreigabeNoetig = neueSumme > ZUSATZLEISTUNG_GRENZE;
  if (kundenfreigabeNoetig && !params.kundenFreigabe) {
    return {
      neueSumme,
      kundenfreigabeNoetig,
      fehler: `Zusatzleistungen ueber ${ZUSATZLEISTUNG_GRENZE} € pro Event brauchen die Zustimmung des Kunden. Bitte die Zustimmung bestätigen.`,
    };
  }
  return { neueSumme, kundenfreigabeNoetig };
}
