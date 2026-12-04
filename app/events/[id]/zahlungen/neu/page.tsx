import Link from "next/link";
import { notFound } from "next/navigation";
import { getEvent, listBuchungen } from "@/lib/event-data";
import {
  EMPTY_ZAHUNG_INPUT,
  berechneAnzahlung,
  berechneRestzahlung,
  berechneRestzahlungFaelligkeit,
  type ZahlungInput,
} from "@/lib/zahlungen";
import { ZahlungForm } from "@/app/components/ZahlungForm";
import { createZahlungAction } from "@/app/events/zahlung-actions";

export const dynamic = "force-dynamic";

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function NeueZahlungPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ art?: string }>;
}) {
  const { id } = await params;
  const { art } = await searchParams;
  const eventNr = Number(id);
  if (!Number.isInteger(eventNr) || eventNr <= 0) notFound();

  const event = await getEvent(eventNr);
  if (!event) notFound();

  const buchungen = await listBuchungen(eventNr);
  const action = createZahlungAction.bind(null, eventNr);

  let initialValues: ZahlungInput = EMPTY_ZAHUNG_INPUT;
  if (art === "Anzahlung") {
    initialValues = {
      ...EMPTY_ZAHUNG_INPUT,
      richtung: "eingehend",
      zahlungsart: "Anzahlung",
      betrag: String(berechneAnzahlung(event.gesamtbudget)),
      faelligkeit: toDateInputValue(event.eventdatum),
    };
  } else if (art === "Restzahlung") {
    initialValues = {
      ...EMPTY_ZAHUNG_INPUT,
      richtung: "eingehend",
      zahlungsart: "Restzahlung",
      betrag: String(berechneRestzahlung(event.gesamtbudget)),
      faelligkeit: toDateInputValue(
        berechneRestzahlungFaelligkeit(event.eventdatum),
      ),
    };
  }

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
        Zahlung erfassen
      </h1>
      <p className="mt-2 text-muted">
        Anzahlung, Restzahlung oder Dienstleisterrechnung erfassen. Die
        Anzahlung beträgt 30 % des geplanten Budgets.
      </p>

      <div className="mt-8">
        <ZahlungForm
          action={action}
          initialValues={initialValues}
          buchungen={buchungen.map((b) => ({
            buchungNr: b.buchungNr,
            label: `${b.dienstleisterName} · ${b.gewerk} · ${b.vereinbarteLeistung}`,
          }))}
          submitLabel="Zahlung anlegen"
          cancelHref={`/events/${eventNr}`}
        />
      </div>
    </main>
  );
}
