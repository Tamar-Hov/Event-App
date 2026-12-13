import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent, listBuchungen } from "@/lib/event-data";
import { EMPTY_DOKUMENT_INPUT } from "@/lib/dokumente";
import { DokumentForm } from "@/app/components/DokumentForm";
import { createDokumentAction } from "@/app/events/dokument-actions";

export const dynamic = "force-dynamic";

export default async function NeuesDokumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const eventNr = Number(id);
  if (!Number.isInteger(eventNr) || eventNr <= 0) notFound();

  const event = await getEvent(eventNr);
  if (!event) notFound();

  const buchungen = await listBuchungen(eventNr);
  const action = createDokumentAction.bind(null, eventNr);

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
        Dokument ablegen
      </h1>
      <p className="mt-2 text-muted">
        Verträge, Angebote, Bestätigungen und Rechnungen am Event ablegen.
        Physische Originale bekommen einen Ablageort, damit das Papier
        wiederzufinden ist.
      </p>

      <div className="mt-8">
        <DokumentForm
          action={action}
          initialValues={EMPTY_DOKUMENT_INPUT}
          buchungen={buchungen.map((b) => ({
            buchungNr: b.buchungNr,
            label: `${b.dienstleisterName} · ${b.gewerk} · ${b.vereinbarteLeistung}`,
          }))}
          submitLabel="Dokument ablegen"
          cancelHref={`/events/${eventNr}`}
        />
      </div>
    </main>
  );
}
