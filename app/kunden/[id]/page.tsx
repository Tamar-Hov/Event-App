import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getKunde, listKundenEvents } from "@/lib/event-data";
import { formatDate } from "@/lib/format";
import { KundenForm } from "@/app/components/KundenForm";
import { StatusBadge } from "@/app/components/StatusBadge";
import { updateKundeAction } from "@/app/kunden/actions";

export const dynamic = "force-dynamic";

export default async function KundeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ gespeichert?: string }>;
}) {
  const { id } = await params;
  const { gespeichert } = await searchParams;

  const kundeNr = Number(id);
  if (!Number.isInteger(kundeNr) || kundeNr <= 0) notFound();

  const kunde = await getKunde(kundeNr);
  if (!kunde) notFound();

  const events = await listKundenEvents(kundeNr);
  const update = updateKundeAction.bind(null, kundeNr);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/kunden"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-accent"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" /> Zurück zu den Kunden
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
        {kunde.name}
      </h1>

      <dl className="mt-6 grid grid-cols-1 gap-6 rounded-2xl border border-border bg-surface p-6 shadow-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Kontakt</dt>
          <dd className="mt-2 text-sm">{kunde.kontakt ?? "–"}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">
            Wiederkehrend
          </dt>
          <dd className="mt-2 text-sm">
            {kunde.wiederkehrend ? (
              <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent">
                wiederkehrend
              </span>
            ) : (
              <span className="text-muted">–</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Events</dt>
          <dd className="mt-2 text-sm tabular-nums">{events.length}</dd>
        </div>
      </dl>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Events
        </h2>
        <p className="mt-2 text-sm text-muted">
          In welchen Events dieser Kunde übernommen ist.
        </p>

        {events.length === 0 ? (
          <p className="mt-6 rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center text-sm text-muted">
            Noch kein Event. Der Kunde steht beim Anlegen eines Events zur
            Auswahl.
          </p>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Event</th>
                  <th className="px-5 py-3 font-medium">Datum</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr
                    key={event.eventNr}
                    className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                  >
                    <td className="px-5 py-4">
                      <Link
                        href={`/events/${event.eventNr}`}
                        className="font-medium underline-offset-4 hover:text-accent hover:underline"
                      >
                        {event.bezeichnung}
                      </Link>
                    </td>
                    <td className="px-5 py-4 tabular-nums">
                      {formatDate(event.eventdatum)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={event.status} />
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
          <KundenForm
            action={update}
            initialValues={{
              name: kunde.name,
              kontakt: kunde.kontakt ?? "",
              wiederkehrend: kunde.wiederkehrend,
            }}
            submitLabel="Änderungen speichern"
            cancelHref="/kunden"
          />
        </div>
      </div>
    </main>
  );
}
