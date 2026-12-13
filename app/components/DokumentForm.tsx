"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  ABLAGEARTEN,
  ABLAGEART_LABEL,
  DOKUMENTARTEN,
  DOKUMENTART_LABEL,
  type DokumentInput,
} from "@/lib/dokumente";
import type { DokumentFormState } from "@/app/events/dokument-actions";

export type BuchungOption = {
  buchungNr: number;
  label: string;
};

type Props = {
  action: (
    prev: DokumentFormState,
    formData: FormData,
  ) => Promise<DokumentFormState>;
  initialValues: DokumentInput;
  buchungen: BuchungOption[];
  submitLabel: string;
  cancelHref: string;
};

const initialState: DokumentFormState = {
  errors: {},
  values: {} as DokumentInput,
};

function FieldError({ message }: { message?: string }) {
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

export function DokumentForm({
  action,
  initialValues,
  buchungen,
  submitLabel,
  cancelHref,
}: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const values = { ...initialValues, ...state.values };
  const errors = state.errors;

  const [ablageart, setAblageart] = useState(initialValues.ablageart);
  const istPhysisch = ablageart === "physisch";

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
        <h2 className="font-display text-lg font-semibold">Dokument</h2>
        <p className="mt-1 text-sm text-muted">
          Vertrag, Angebot, Bestätigung oder Rechnung am Event ablegen – digital
          oder als physisches Original mit Ablageort.
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="bezeichnung" className={labelClass}>
              Bezeichnung <span className="text-danger">*</span>
            </label>
            <input
              id="bezeichnung"
              name="bezeichnung"
              defaultValue={values.bezeichnung}
              placeholder="z. B. Vertrag Location Schlossblick"
              className={`${inputClass} ${errors.bezeichnung ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.bezeichnung)}
            />
            <FieldError message={errors.bezeichnung} />
          </div>

          <div>
            <label htmlFor="dokumentart" className={labelClass}>
              Dokumentart <span className="text-danger">*</span>
            </label>
            <select
              id="dokumentart"
              name="dokumentart"
              defaultValue={values.dokumentart}
              className={`${inputClass} ${errors.dokumentart ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.dokumentart)}
            >
              {DOKUMENTARTEN.map((art) => (
                <option key={art} value={art}>
                  {DOKUMENTART_LABEL[art]}
                </option>
              ))}
            </select>
            <FieldError message={errors.dokumentart} />
          </div>

          <div>
            <label htmlFor="ablageart" className={labelClass}>
              Ablageart <span className="text-danger">*</span>
            </label>
            <select
              id="ablageart"
              name="ablageart"
              value={ablageart}
              onChange={(event) => setAblageart(event.target.value)}
              className={`${inputClass} ${errors.ablageart ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.ablageart)}
            >
              {ABLAGEARTEN.map((art) => (
                <option key={art} value={art}>
                  {ABLAGEART_LABEL[art]}
                </option>
              ))}
            </select>
            <FieldError message={errors.ablageart} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ablageort" className={labelClass}>
              Ablageort {istPhysisch ? <span className="text-danger">*</span> : null}
            </label>
            <input
              id="ablageort"
              name="ablageort"
              defaultValue={values.ablageort}
              placeholder={
                istPhysisch
                  ? "z. B. Ordner 2026, Regal A"
                  : "z. B. /Rechnungen/meyer.pdf oder Link"
              }
              className={`${inputClass} ${errors.ablageort ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.ablageort)}
            />
            {istPhysisch ? (
              <p className="mt-1 text-xs text-muted">
                Wo liegt das Papier-Original? Der Hinweis erscheint dann am
                Event.
              </p>
            ) : null}
            <FieldError message={errors.ablageort} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="buchungNr" className={labelClass}>
              Buchung
            </label>
            <select
              id="buchungNr"
              name="buchungNr"
              defaultValue={values.buchungNr}
              className={`${inputClass} ${errors.buchungNr ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.buchungNr)}
            >
              <option value="">Ohne Buchung</option>
              {buchungen.map((b) => (
                <option key={b.buchungNr} value={b.buchungNr}>
                  {b.label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted">
              Eine Rechnung gilt als offen, solange ihre Buchung noch nicht
              bezahlt ist.
            </p>
            <FieldError message={errors.buchungNr} />
          </div>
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
