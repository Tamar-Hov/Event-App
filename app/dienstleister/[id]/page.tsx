import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getDienstleister,
  listDienstleisterBuchungen,
  listGewerke,
} from "@/lib/event-data";
import { gewerkeListe } from "@/lib/dienstleister";
import { formatDate, formatEuro } from "@/lib/format";
import { DienstleisterForm } from "@/app/components/DienstleisterForm";
import { BewertungAnzeige } from "@/app/components/BewertungAnzeige";
import { BuchungStatusBadge } from "@/app/components/BuchungStatusBadge";
import { updateDienstleisterAction } from "@/app/dienstleister/actions";

export const dynamic = "force-dynamic";

export default async function DienstleisterDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ gespeichert?: string }>;
}) {
  const { id } = await params;
  const { gespeichert } = await searchParams;

  const dienstleisterNr = Number(id);
  if (!Number.isInteger(dienstleisterNr) || dienstleisterNr <= 0) notFound();

  const dienstleister = await getDienstleister(dienstleisterNr);
  if (!dienstleister) notFound();

  const buchungen = await listDienstleisterBuchungen(dienstleisterNr);
  const gewerkeOptionen = await listGewerke();
  const gewerke = gewerkeListe(dienstleister.gewerke);
  const update = updateDienstleisterAction.bind(null, dienstleisterNr);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/dienstleister"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-accent"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" /> Zurück zu den
        Dienstleistern
      </Link>

      {gespeichert ? (
        <p
          className="mt-6 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
          role="status"
        >
          Stammdaten gespeichert.
        </p>
      ) : null}

      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">
        {dienstleister.name}
      </h1>

      <dl className="mt-6 grid grid-cols-1 gap-6 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Gewerke</dt>
          <dd className="mt-2">
            {gewerke.length === 0 ? (
              <span className="text-sm text-muted">–</span>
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
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">
            Bewertung
          </dt>
          <dd className="mt-2">
            <BewertungAnzeige bewertung={dienstleister.bewertung} />
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Kontakt</dt>
          <dd className="mt-2 text-sm">{dienstleister.kontakt ?? "–"}</dd>
        </div>
      </dl>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Buchungen
        </h2>
        <p className="mt-2 text-sm text-muted">
          In welchen Events dieser Dienstleister gebucht ist.
        </p>

        {buchungen.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center text-sm text-muted">
            Noch keine Buchungen. Der Dienstleister steht in jedem Event zur
            Auswahl.
          </p>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Event</th>
                  <th className="px-5 py-3 font-medium">Datum</th>
                  <th className="px-5 py-3 font-medium">Leistung</th>
                  <th className="px-5 py-3 text-right font-medium">Preis</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {buchungen.map((b) => (
                  <tr
                    key={b.buchungNr}
                    className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                  >
                    <td className="px-5 py-4">
                      <Link
                        href={`/events/${b.eventNr}`}
                        className="font-medium underline-offset-4 hover:text-accent hover:underline"
                      >
                        {b.eventBezeichnung}
                      </Link>
                      <span className="mt-0.5 block text-xs text-muted">
                        {b.gewerk}
                      </span>
                    </td>
                    <td className="px-5 py-4 tabular-nums">
                      {formatDate(b.eventdatum)}
                    </td>
                    <td className="px-5 py-4">{b.vereinbarteLeistung}</td>
                    <td className="px-5 py-4 text-right tabular-nums">
                      {formatEuro(b.preis)}
                    </td>
                    <td className="px-5 py-4">
                      <BuchungStatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="mt-12">
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Stammdaten bearbeiten
        </h2>
        <div className="mt-6">
          <DienstleisterForm
            action={update}
            initialValues={{
              name: dienstleister.name,
              kontakt: dienstleister.kontakt ?? "",
              gewerke: dienstleister.gewerke ?? "",
              bewertung:
                dienstleister.bewertung === null
                  ? ""
                  : String(dienstleister.bewertung),
              notiz: dienstleister.notiz ?? "",
              zahlungsbedingungen: dienstleister.zahlungsbedingungen ?? "",
              stornobedingungen: dienstleister.stornobedingungen ?? "",
            }}
            gewerkeOptionen={gewerkeOptionen}
            submitLabel="Änderungen speichern"
            cancelHref="/dienstleister"
          />
        </div>
      </div>
    </main>
  );
}
