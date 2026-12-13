import Link from "next/link";
import { listKunden } from "@/lib/event-data";
import { EMPTY_EVENT_INPUT } from "@/lib/events";
import { EventForm } from "@/app/components/EventForm";
import { createEventAction } from "@/app/events/actions";

export const dynamic = "force-dynamic";

export default async function NeuesEventPage() {
  const kunden = await listKunden();

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/"
        className="text-sm font-medium text-muted transition hover:text-accent"
      >
        ← Zurück zur Übersicht
      </Link>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">
        Neues Event
      </h1>
      <p className="mt-2 text-muted">
        Kunde wählen oder anlegen, dann die Eckdaten des Events erfassen.
      </p>

      <div className="mt-8">
        <EventForm
          action={createEventAction}
          initialValues={EMPTY_EVENT_INPUT}
          kunden={kunden.map((k) => ({
            kundeNr: k.kundeNr,
            name: k.name,
            kontakt: k.kontakt,
            wiederkehrend: k.wiederkehrend,
          }))}
          submitLabel="Event anlegen"
          cancelHref="/"
        />
      </div>
    </main>
  );
}
