import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent, listNutzer } from "@/lib/event-data";
import { EMPTY_AUFGABE_INPUT } from "@/lib/aufgaben";
import { AufgabenForm } from "@/app/components/AufgabenForm";
import { createAufgabeAction } from "@/app/events/aufgabe-actions";

export const dynamic = "force-dynamic";

export default async function NeueAufgabePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const eventNr = Number(id);
  if (!Number.isInteger(eventNr) || eventNr <= 0) notFound();

  const event = await getEvent(eventNr);
  if (!event) notFound();

  const nutzer = await listNutzer();
  const action = createAufgabeAction.bind(null, eventNr);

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
        Aufgabe oder Termin anlegen
      </h1>
      <p className="mt-2 text-muted">
        Titel und Art festlegen, Verantwortliche wählen und die Fälligkeit
        setzen.
      </p>

      <div className="mt-8">
        <AufgabenForm
          action={action}
          initialValues={EMPTY_AUFGABE_INPUT}
          nutzer={nutzer.map((n) => ({
            nutzerNr: n.nutzerNr,
            name: n.name,
            rolle: n.rolle,
          }))}
          submitLabel="Aufgabe anlegen"
          cancelHref={`/events/${eventNr}`}
        />
      </div>
    </main>
  );
}
