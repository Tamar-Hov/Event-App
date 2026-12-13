import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listGewerke } from "@/lib/event-data";
import { EMPTY_DIENSTLEISTER_INPUT } from "@/lib/dienstleister";
import { DienstleisterForm } from "@/app/components/DienstleisterForm";
import { createDienstleisterAction } from "@/app/dienstleister/actions";

export const dynamic = "force-dynamic";

export default async function NeuerDienstleisterPage() {
  const gewerke = await listGewerke();

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/dienstleister"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-accent"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" /> Zurück zu den
        Dienstleistern
      </Link>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">
        Neuer Dienstleister
      </h1>
      <p className="mt-2 text-muted">
        Stammdaten einmal pflegen. Danach steht der Dienstleister mit Gewerken
        und Bedingungen in jedem Event zur Auswahl.
      </p>

      <div className="mt-8">
        <DienstleisterForm
          action={createDienstleisterAction}
          initialValues={EMPTY_DIENSTLEISTER_INPUT}
          gewerkeOptionen={gewerke}
          submitLabel="Dienstleister anlegen"
          cancelHref="/dienstleister"
        />
      </div>
    </main>
  );
}
