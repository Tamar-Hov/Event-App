import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent, listKunden } from "@/lib/event-data";
import {
  EVENTSTATUS,
  EVENTSTATUS_LABEL,
  type Eventstatus,
} from "@/lib/events";
import { formatDateLong, formatEuro, formatNumber } from "@/lib/format";
import { EventForm } from "@/app/components/EventForm";
import { StatusBadge } from "@/app/components/StatusBadge";
import { updateEventAction, updateStatusAction } from "@/app/events/actions";

export const dynamic = "force-dynamic";

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ gespeichert?: string }>;
}) {
  const { id } = await params;
  const { gespeichert } = await searchParams;

  const eventNr = Number(id);
  if (!Number.isInteger(eventNr) || eventNr <= 0) notFound();

  const event = await getEvent(eventNr);
  if (!event) notFound();

  const kunden = await listKunden();
  const update = updateEventAction.bind(null, eventNr);
  const setStatus = updateStatusAction.bind(null, eventNr);
  const status = event.status as Eventstatus;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/"
        className="text-sm font-medium text-muted transition hover:text-accent"
      >
        ← Zurück zur Übersicht
      </Link>

      {gespeichert ? (
        <p
          className="mt-4 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
          role="status"
        >
          Änderungen gespeichert.
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Event #{event.eventNr}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
            {event.bezeichnung}
          </h1>
          <p className="mt-2 text-muted">{formatDateLong(event.eventdatum)}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-3">
        <Summary label="Kunde" value={event.kunde.name} />
        <Summary label="Gäste" value={formatNumber(event.gaestezahl)} />
        <Summary label="Budget" value={formatEuro(event.gesamtbudget)} />
      </dl>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-medium text-muted">Status schnell ändern</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {EVENTSTATUS.map((option) => {
            const active = option === status;
            return (
              <form key={option} action={setStatus}>
                <input type="hidden" name="status" value={option} />
                <button
                  type="submit"
                  disabled={active}
                  className={
                    active
                      ? "rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background"
                      : "rounded-full border border-border px-4 py-1.5 text-xs font-medium transition hover:border-accent hover:text-accent"
                  }
                >
                  {EVENTSTATUS_LABEL[option]}
                </button>
              </form>
            );
          })}
        </div>
      </section>

      <div className="mt-10">
        <EventForm
          action={update}
          initialValues={{
            kundeNr: String(event.kundeNr),
            kundeName: event.kunde.name,
            kundeKontakt: event.kunde.kontakt ?? "",
            kundeWiederkehrend: event.kunde.wiederkehrend,
            bezeichnung: event.bezeichnung,
            eventtyp: event.eventtyp,
            eventdatum: toDateInputValue(event.eventdatum),
            gaestezahl: String(event.gaestezahl),
            gesamtbudget: String(event.gesamtbudget),
            status,
          }}
          kunden={kunden.map((k) => ({ kundeNr: k.kundeNr, name: k.name }))}
          submitLabel="Änderungen speichern"
          cancelHref="/"
        />
      </div>
    </main>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 font-medium tabular-nums">{value}</dd>
    </div>
  );
}
