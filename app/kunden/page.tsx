import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { listKundenUebersicht } from "@/lib/event-data";

export const dynamic = "force-dynamic";

export default async function KundenPage() {
  const kunden = await listKundenUebersicht();

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Stammdaten
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">
            Kunden
          </h1>
          <p className="mt-2 text-muted">
            {kunden.length === 0
              ? "Noch keine Kunden angelegt."
              : `${kunden.length} Kunden gepflegt`}
          </p>
        </div>
        <Link
          href="/kunden/neu"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
        >
          <Plus aria-hidden className="h-4 w-4" /> Neuer Kunde
        </Link>
      </div>

      {kunden.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Kontakt</th>
                <th className="px-5 py-3 text-right font-medium">Events</th>
                <th className="px-5 py-3 text-right font-medium">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {kunden.map((kunde) => (
                <tr
                  key={kunde.kundeNr}
                  className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                >
                  <td className="px-5 py-4">
                    <Link
                      href={`/kunden/${kunde.kundeNr}`}
                      className="font-medium underline-offset-4 hover:text-accent hover:underline"
                    >
                      {kunde.name}
                    </Link>
                    {kunde.wiederkehrend ? (
                      <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">
                        wiederkehrend
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4 text-muted">{kunde.kontakt ?? "–"}</td>
                  <td className="px-5 py-4 text-right tabular-nums">
                    {kunde.anzahlEvents}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/kunden/${kunde.kundeNr}`}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium transition hover:border-accent hover:text-accent"
                    >
                      Bearbeiten
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

function EmptyState() {
  return (
    <div className="mt-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Users aria-hidden className="h-6 w-6" />
      </div>
      <h2 className="mt-5 font-display text-xl font-semibold">
        Noch keine Kunden
      </h2>
      <p className="mt-2 max-w-md text-muted">
        Lege einen Kunden mit Name, Kontakt und Kennzeichen „wiederkehrend“ an.
        Danach steht er in jedem Event zur Auswahl.
      </p>
      <Link
        href="/kunden/neu"
        className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
      >
        Kunde anlegen
      </Link>
    </div>
  );
}
