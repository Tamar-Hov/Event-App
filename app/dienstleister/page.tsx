import Link from "next/link";
import { Plus } from "lucide-react";
import { listDienstleister } from "@/lib/event-data";
import { gewerkeListe } from "@/lib/dienstleister";
import { BewertungAnzeige } from "@/app/components/BewertungAnzeige";

export const dynamic = "force-dynamic";

export default async function DienstleisterPage() {
  const dienstleister = await listDienstleister();

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Stammdaten
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">
            Dienstleister
          </h1>
          <p className="mt-2 text-muted">
            {dienstleister.length === 0
              ? "Noch keine Dienstleister angelegt."
              : `${dienstleister.length} Dienstleister gepflegt`}
          </p>
        </div>
        <Link
          href="/dienstleister/neu"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
        >
          <Plus aria-hidden className="h-4 w-4" /> Neuer Dienstleister
        </Link>
      </div>

      {dienstleister.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Gewerke</th>
                <th className="px-5 py-3 font-medium">Bewertung</th>
                <th className="px-5 py-3 font-medium">Kontakt</th>
                <th className="px-5 py-3 text-right font-medium">Buchungen</th>
                <th className="px-5 py-3 text-right font-medium">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {dienstleister.map((d) => {
                const gewerke = gewerkeListe(d.gewerke);
                return (
                  <tr
                    key={d.dienstleisterNr}
                    className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                  >
                    <td className="px-5 py-4">
                      <Link
                        href={`/dienstleister/${d.dienstleisterNr}`}
                        className="font-medium underline-offset-4 hover:text-accent hover:underline"
                      >
                        {d.name}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      {gewerke.length === 0 ? (
                        <span className="text-muted">–</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {gewerke.map((gewerk) => (
                            <span
                              key={gewerk}
                              className="inline-flex items-center rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-foreground"
                            >
                              {gewerk}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <BewertungAnzeige bewertung={d.bewertung} />
                    </td>
                    <td className="px-5 py-4 text-muted">
                      {d.kontakt ?? "–"}
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums">
                      {d.anzahlBuchungen}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link
                        href={`/dienstleister/${d.dienstleisterNr}`}
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium transition hover:border-accent hover:text-accent"
                      >
                        Bearbeiten
                      </Link>
                    </td>
                  </tr>
                );
              })}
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
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-2xl text-accent">
        ✶
      </div>
      <h2 className="mt-5 font-display text-xl font-semibold">
        Noch keine Dienstleister
      </h2>
      <p className="mt-2 max-w-md text-muted">
        Lege einen Dienstleister mit Kontakt, Gewerken, Bewertung und
        Bedingungen an. Danach steht er in jedem Event zur Auswahl.
      </p>
      <Link
        href="/dienstleister/neu"
        className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
      >
        Dienstleister anlegen
      </Link>
    </div>
  );
}
