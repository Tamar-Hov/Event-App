import Link from "next/link";
import { listEvents } from "@/lib/event-data";
import { sortForOverview, EVENTTYP_LABEL, type Eventtyp, type Eventstatus } from "@/lib/events";
import { formatDate, formatEuro, formatNumber } from "@/lib/format";
import { StatusBadge } from "@/app/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function Home() {
  const rows = await listEvents();
  const events = sortForOverview(
    rows.map((row) => ({
      ...row,
      eventtyp: row.eventtyp as Eventtyp,
      status: row.status as Eventstatus,
    })),
  );

  const runningCount = events.filter((e) => e.status !== "Abgeschlossen").length;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Übersicht
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">
            Events
          </h1>
          <p className="mt-2 text-muted">
            {events.length === 0
              ? "Noch keine Events angelegt."
              : `${runningCount} laufend · ${events.length} gesamt`}
          </p>
        </div>
        <Link
          href="/events/neu"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
        >
          <span aria-hidden>+</span> Neues Event
        </Link>
      </div>

      {events.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">Kunde</th>
                <th className="px-5 py-3 font-medium">Event</th>
                <th className="px-5 py-3 font-medium">Typ</th>
                <th className="px-5 py-3 font-medium">Datum</th>
                <th className="px-5 py-3 text-right font-medium">Gäste</th>
                <th className="px-5 py-3 text-right font-medium">Budget</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr
                  key={event.eventNr}
                  className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                >
                  <td className="px-5 py-4">
                    <span className="font-medium">{event.kundeName}</span>
                    {event.kundeWiederkehrend ? (
                      <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs text-accent">
                        wiederkehrend
                      </span>
                    ) : null}
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      href={`/events/${event.eventNr}`}
                      className="font-medium underline-offset-4 hover:text-accent hover:underline"
                    >
                      {event.bezeichnung}
                    </Link>
                  </td>
                  <td className="px-5 py-4 text-muted">
                    {EVENTTYP_LABEL[event.eventtyp]}
                  </td>
                  <td className="px-5 py-4 tabular-nums">
                    {formatDate(event.eventdatum)}
                  </td>
                  <td className="px-5 py-4 text-right tabular-nums">
                    {formatNumber(event.gaestezahl)}
                  </td>
                  <td className="px-5 py-4 text-right tabular-nums">
                    {formatEuro(event.gesamtbudget)}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={event.status} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/events/${event.eventNr}`}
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
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-2xl text-accent">
        ✶
      </div>
      <h2 className="mt-5 font-display text-xl font-semibold">
        Der erste Event wartet
      </h2>
      <p className="mt-2 max-w-md text-muted">
        Lege ein Event mit Kunde, Typ, Datum, Gästezahl und Budget an. Danach
        erscheint es hier in der Übersicht.
      </p>
      <Link
        href="/events/neu"
        className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
      >
        Event anlegen
      </Link>
    </div>
  );
}
