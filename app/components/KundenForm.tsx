"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import type { KundeInput } from "@/lib/kunden";
import type { KundeFormState } from "@/app/kunden/actions";

type Props = {
  action: (prev: KundeFormState, formData: FormData) => Promise<KundeFormState>;
  initialValues: KundeInput;
  submitLabel: string;
  cancelHref: string;
};

const initialState: KundeFormState = {
  errors: {},
  values: {} as KundeInput,
};

function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-sm text-danger" role="alert">
      {message}
    </p>
  );
}

const labelClass = "text-sm font-medium text-foreground";
const inputClass =
  "mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30";
const errorInputClass = "border-danger focus:border-danger focus:ring-danger/20";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-contrast transition hover:brightness-110 disabled:opacity-60"
    >
      {pending ? "Speichert …" : label}
    </button>
  );
}

export function KundenForm({
  action,
  initialValues,
  submitLabel,
  cancelHref,
}: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const values = { ...initialValues, ...state.values };
  const errors = state.errors;

  return (
    <form action={formAction} className="space-y-8" noValidate>
      {state.message ? (
        <p
          className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {state.message}
        </p>
      ) : null}

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="font-display text-lg font-semibold">Stammdaten</h2>
        <p className="mt-1 text-sm text-muted">
          Kontakt pflegen. Diese Angaben stehen in jedem Event zur Auswahl.
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className={labelClass}>
              Name <span className="text-danger">*</span>
            </label>
            <input
              id="name"
              name="name"
              defaultValue={values.name}
              placeholder="z. B. Stadt Musterstadt"
              className={`${inputClass} ${errors.name ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.name)}
            />
            <FieldError message={errors.name} />
          </div>

          <div>
            <label htmlFor="kontakt" className={labelClass}>
              Kontakt
            </label>
            <input
              id="kontakt"
              name="kontakt"
              defaultValue={values.kontakt}
              placeholder="Name, Telefon oder E-Mail"
              className={`${inputClass} ${errors.kontakt ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.kontakt)}
            />
            <FieldError message={errors.kontakt} />
          </div>

          <label className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              name="wiederkehrend"
              defaultChecked={values.wiederkehrend}
              className="h-4 w-4 rounded border-border accent-[var(--accent)]"
            />
            <span className="text-sm font-medium text-foreground">
              Wiederkehrender Kunde
            </span>
          </label>
          <p className="-mt-3 text-xs text-muted sm:col-span-2">
            Bei wiederkehrenden Kunden vor jedem neuen Event Kontakt, Preise und
            Verfügbarkeit prüfen.
          </p>
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <Link
          href={cancelHref}
          className="rounded-lg px-4 py-2.5 text-sm font-medium text-muted transition hover:text-foreground"
        >
          Abbrechen
        </Link>
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
