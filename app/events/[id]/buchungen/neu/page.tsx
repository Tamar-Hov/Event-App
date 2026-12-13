import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getEvent,
  getEventBudget,
  listDienstleister,
  listGewerke,
} from "@/lib/event-data";
import { EMPTY_BUCHUNG_INPUT } from "@/lib/buchungen";
import { istBudgetVerbraucht } from "@/lib/budget";
import { BuchungForm } from "@/app/components/BuchungForm";
import { createBuchungAction } from "@/app/events/buchung-actions";

export const dynamic = "force-dynamic";

export default async function NeueBuchungPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const eventNr = Number(id);
  if (!Number.isInteger(eventNr) || eventNr <= 0) notFound();

  const event = await getEvent(eventNr);
  if (!event) notFound();

  const dienstleister = await listDienstleister();
  const gewerke = await listGewerke();
  const action = createBuchungAction.bind(null, eventNr);
  const budget = await getEventBudget(eventNr);
  const budgetVerbraucht = budget ? istBudgetVerbraucht(budget) : false;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href={`/events/${eventNr}`}
        className="text-sm font-medium text-muted transition hover:text-accent"
      >
        ← Zurück zum Event
      </Link>
      <p className="mt-4 text-sm font-medium uppercase tracking-[0.2em] text-accent">
        {event.bezeichnung}
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
        Dienstleister buchen
      </h1>
      <p className="mt-2 text-muted">
        Dienstleister wählen oder anlegen, dann Leistung, Menge und Preis
        erfassen.
      </p>

      <div className="mt-8">
        <BuchungForm
          action={action}
          initialValues={EMPTY_BUCHUNG_INPUT}
          dienstleister={dienstleister.map((d) => ({
            dienstleisterNr: d.dienstleisterNr,
            name: d.name,
          }))}
          gewerke={gewerke}
          submitLabel="Buchung anlegen"
          cancelHref={`/events/${eventNr}`}
          budgetVerbraucht={budgetVerbraucht}
        />
      </div>
    </main>
  );
}
