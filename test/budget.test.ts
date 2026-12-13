import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BUDGET_SPERRE_PROZENT,
  BUDGET_WARNUNG_PROZENT,
  ZUSATZLEISTUNG_GRENZE,
  berechneBudget,
  istBudgetVerbraucht,
  pruefeBudgetNeubuchung,
  pruefeNeueZusatzleistung,
  type BudgetBuchung,
} from "../lib/budget.ts";

function buchung(overrides: Partial<BudgetBuchung> = {}): BudgetBuchung {
  return { preis: 1000, status: "angefragt", ...overrides };
}

test("BR3: Kennzahlen geplant/verplant/ausgegeben/offen", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [
      buchung({ preis: 4000, status: "bezahlt" }),
      buchung({ preis: 3000, status: "schriftlichBestaetigt" }),
    ],
  });
  assert.equal(k.geplant, 10000);
  assert.equal(k.verplant, 7000);
  assert.equal(k.ausgegeben, 4000);
  assert.equal(k.offen, 3000);
  assert.equal(k.prozent, 70);
  assert.equal(k.status, "ok");
});

test("BR3: Warnung ab 85 %", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [buchung({ preis: 8500 })],
  });
  assert.equal(k.prozent, 85);
  assert.equal(k.status, "warnung");
  assert.equal(k.gesperrt, false);
  assert.equal(BUDGET_WARNUNG_PROZENT, 85);
});

test("BR3: 84 % ist noch keine Warnung", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [buchung({ preis: 8400 })],
  });
  assert.equal(k.status, "ok");
});

test("BR3: Sperre ab 100 %, Neubuchung blockiert", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [buchung({ preis: 10000 })],
  });
  assert.equal(k.prozent, 100);
  assert.equal(k.status, "sperre");
  assert.equal(k.gesperrt, true);
  assert.equal(BUDGET_SPERRE_PROZENT, 100);

  const pruefung = pruefeBudgetNeubuchung(k);
  assert.equal(pruefung.erlaubt, false);
  assert.ok(pruefung.grund);
});

test("BR3: Freigabe der Inhaberin hebt die Sperre auf", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: true,
    buchungen: [buchung({ preis: 11000 })],
  });
  assert.equal(k.status, "sperre");
  assert.equal(k.freigegeben, true);
  assert.equal(k.gesperrt, false);
  assert.equal(pruefeBudgetNeubuchung(k).erlaubt, true);
});

test("BR3: Warnung blockiert keine neuen Buchungen", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [buchung({ preis: 9000 })],
  });
  assert.equal(k.status, "warnung");
  assert.equal(pruefeBudgetNeubuchung(k).erlaubt, true);
});

test("BR3: Zusatzleistungen bis 500 € pro Event ohne Kundenzustimmung", () => {
  const r = pruefeNeueZusatzleistung({
    bisherigeSumme: 300,
    preis: 200,
    kundenFreigabe: false,
  });
  assert.equal(r.neueSumme, 500);
  assert.equal(r.kundenfreigabeNoetig, false);
  assert.equal(r.fehler, undefined);
});

test("BR3: Zusatzleistungen ueber 500 € pro Event brauchen Kundenzustimmung", () => {
  const ohne = pruefeNeueZusatzleistung({
    bisherigeSumme: 300,
    preis: 250,
    kundenFreigabe: false,
  });
  assert.equal(ohne.neueSumme, 550);
  assert.equal(ohne.kundenfreigabeNoetig, true);
  assert.ok(ohne.fehler);

  const mit = pruefeNeueZusatzleistung({
    bisherigeSumme: 300,
    preis: 250,
    kundenFreigabe: true,
  });
  assert.equal(mit.kundenfreigabeNoetig, true);
  assert.equal(mit.fehler, undefined);
});

test("BR3: Summe ueber mehrere Zusatzleistungen zaehlt (pro Event)", () => {
  const k = berechneBudget({
    gesamtbudget: 20000,
    budgetFreigabe: false,
    buchungen: [
      buchung({ preis: 300, istZusatzleistung: true, kundenFreigabe: true }),
      buchung({ preis: 250, istZusatzleistung: true, kundenFreigabe: false }),
      buchung({ preis: 5000, istZusatzleistung: false }),
    ],
  });
  assert.equal(k.zusatzSumme, 550);
  assert.equal(k.zusatzUeberschritten, true);
  assert.equal(k.zusatzKundenfreigabeFehlt, true);
  assert.equal(ZUSATZLEISTUNG_GRENZE, 500);
});

test("BR3: Event ohne Buchungen ist zu 0 % verplant und offen", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [],
  });
  assert.equal(k.verplant, 0);
  assert.equal(k.ausgegeben, 0);
  assert.equal(k.offen, 0);
  assert.equal(k.prozent, 0);
  assert.equal(k.status, "ok");
  assert.equal(pruefeBudgetNeubuchung(k).erlaubt, true);
});

test("BR3: deutlich ueber 100 % ist gesperrt (ohne Freigabe)", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [buchung({ preis: 12500 })],
  });
  assert.equal(k.prozent, 125);
  assert.equal(k.status, "sperre");
  assert.equal(k.gesperrt, true);
  assert.equal(pruefeBudgetNeubuchung(k).erlaubt, false);
});

test("BR3: ausgegeben zaehlt nur den Status bezahlt", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [
      buchung({ preis: 2000, status: "bezahlt" }),
      buchung({ preis: 1500, status: "geleistet" }),
      buchung({ preis: 500, status: "schriftlichBestaetigt" }),
    ],
  });
  assert.equal(k.verplant, 4000);
  assert.equal(k.ausgegeben, 2000);
  assert.equal(k.offen, 2000);
});

test("BR3: Zusatzsumme exakt auf der Grenze bleibt ohne Kundenzustimmung", () => {
  const k = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [
      buchung({ preis: 200, istZusatzleistung: true, kundenFreigabe: false }),
      buchung({ preis: 300, istZusatzleistung: true, kundenFreigabe: false }),
    ],
  });
  assert.equal(k.zusatzSumme, 500);
  assert.equal(k.zusatzUeberschritten, false);
  assert.equal(k.zusatzKundenfreigabeFehlt, false);
});

test("BR3: istBudgetVerbraucht erst ab der Sperre (100 %)", () => {
  const unterWarnung = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [buchung({ preis: 8400 })],
  });
  assert.equal(istBudgetVerbraucht(unterWarnung), false);

  const warnung = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [buchung({ preis: 8500 })],
  });
  assert.equal(istBudgetVerbraucht(warnung), false);

  const sperre = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: false,
    buchungen: [buchung({ preis: 10000 })],
  });
  assert.equal(istBudgetVerbraucht(sperre), true);

  const freigegeben = berechneBudget({
    gesamtbudget: 10000,
    budgetFreigabe: true,
    buchungen: [buchung({ preis: 12000 })],
  });
  assert.equal(istBudgetVerbraucht(freigegeben), true);
});
