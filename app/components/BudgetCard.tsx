import { formatEuro } from "@/lib/format";
import {
  BUDGET_SPERRE_PROZENT,
  BUDGET_WARNUNG_PROZENT,
  ZUSATZLEISTUNG_GRENZE,
  type BudgetKennzahlen,
} from "@/lib/budget";
import { setBudgetFreigabeAction } from "@/app/events/buchung-actions";

const STATUS_TEXT: Record<BudgetKennzahlen["status"], string> = {
  ok: "Im Budget",
  warnung: "Budget fast verplant",
  sperre: "Budget verplant",
};

function Kennzahl({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd
        className={`mt-1 text-lg font-medium tabular-nums ${muted ? "text-muted" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}

export function BudgetCard({
  eventNr,
  budget,
}: {
  eventNr: number;
  budget: BudgetKennzahlen;
}) {
  const breite = Math.min(Math.max(budget.prozent, 0), 100);
  const balkenFarbe =
    budget.status === "sperre"
      ? "bg-danger"
      : budget.status === "warnung"
        ? "bg-accent"
        : "bg-success";

  const setFreigabe = setBudgetFreigabeAction.bind(null, eventNr);

  return (
    <section className="mt-6 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Budget</h2>
          <p className="mt-1 text-sm text-muted">
            Warnung ab {BUDGET_WARNUNG_PROZENT} %, Sperre ab{" "}
            {BUDGET_SPERRE_PROZENT} % des geplanten Budgets.
          </p>
        </div>
        <span
          className={
            budget.status === "sperre"
              ? "rounded-full bg-danger-soft px-3 py-1 text-xs font-medium text-danger"
              : budget.status === "warnung"
                ? "rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent"
                : "rounded-full bg-success-soft px-3 py-1 text-xs font-medium text-success"
          }
        >
          {STATUS_TEXT[budget.status]} · {budget.prozent} %
        </span>
      </div>

      <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
        <div
          className={`h-full rounded-full ${balkenFarbe}`}
          style={{ width: `${breite}%` }}
        />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Kennzahl label="Geplant" value={formatEuro(budget.geplant)} />
        <Kennzahl label="Verplant" value={formatEuro(budget.verplant)} />
        <Kennzahl label="Ausgegeben" value={formatEuro(budget.ausgegeben)} />
        <Kennzahl label="Offen" value={formatEuro(budget.offen)} muted />
      </dl>

      {budget.status === "sperre" ? (
        <div
          className={`mt-5 rounded-lg px-4 py-3 text-sm ${
            budget.freigegeben
              ? "bg-success-soft text-success"
              : "bg-danger-soft text-danger"
          }`}
          role="alert"
        >
          {budget.freigegeben ? (
            <p>
              Das Budget ist zu {budget.prozent} % verplant und wurde von der
              Inhaberin freigegeben. Neue Buchungen sind wieder möglich.
            </p>
          ) : (
            <p>
              Das Budget ist zu {budget.prozent} % verplant. Neue Buchungen sind
              gesperrt, bis die Inhaberin freigibt.
            </p>
          )}
          <form action={setFreigabe} className="mt-3">
            <input
              type="hidden"
              name="freigabe"
              value={budget.freigegeben ? "0" : "1"}
            />
            <button
              type="submit"
              className={
                budget.freigegeben
                  ? "rounded-lg border border-border px-4 py-2 text-xs font-medium text-muted transition hover:text-foreground"
                  : "rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-background transition hover:brightness-110"
              }
            >
              {budget.freigegeben
                ? "Freigabe zurücknehmen"
                : "Budget freigeben"}
            </button>
          </form>
        </div>
      ) : null}

      {budget.zusatzUeberschritten ? (
        <p
          className={`mt-4 rounded-lg px-4 py-3 text-sm ${
            budget.zusatzKundenfreigabeFehlt
              ? "bg-accent-soft text-accent"
              : "bg-success-soft text-success"
          }`}
        >
          Zusatzleistungen: {formatEuro(budget.zusatzSumme)} von{" "}
          {ZUSATZLEISTUNG_GRENZE} € ohne Kundenzustimmung.{" "}
          {budget.zusatzKundenfreigabeFehlt
            ? "Für den Betrag über der Grenze fehlt noch die Zustimmung des Kunden."
            : "Die Zustimmung des Kunden ist erfasst."}
        </p>
      ) : null}
    </section>
  );
}
