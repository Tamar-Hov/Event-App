import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EMPTY_KUNDE_INPUT } from "@/lib/kunden";
import { KundenForm } from "@/app/components/KundenForm";
import { createKundeAction } from "@/app/kunden/actions";

export const dynamic = "force-dynamic";

export default function NeuerKundePage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/kunden"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted transition hover:text-accent"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" /> Zurück zu den Kunden
      </Link>
      <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight">
        Neuer Kunde
      </h1>
      <p className="mt-2 text-muted">
        Stammdaten einmal pflegen. Danach steht der Kunde in jedem Event zur
        Auswahl.
      </p>

      <div className="mt-8">
        <KundenForm
          action={createKundeAction}
          initialValues={EMPTY_KUNDE_INPUT}
          submitLabel="Kunde anlegen"
          cancelHref="/kunden"
        />
      </div>
    </main>
  );
}
