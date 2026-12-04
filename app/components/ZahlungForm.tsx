"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  ZAHLUNGSARTEN,
  ZAHLUNGSART_LABEL,
  ZAHLUNGSRICHTUNGEN,
  ZAHLUNGSRICHTUNG_LABEL,
  ZAHLUNGSSTATUS,
  ZAHLUNGSSTATUS_LABEL,
  type ZahlungInput,
} from "@/lib/zahlungen";
import type { ZahlungFormState } from "@/app/events/zahlung-actions";

export type BuchungOption = {
  buchungNr: number;
  label: string;
};

type Props = {
  action: (prev: ZahlungFormState, formData: FormData) => Promise<ZahlungFormState>;
  initialValues: ZahlungInput;
  buchungen: BuchungOption[];
  submitLabel: string;
  cancelHref: string;
};

const initialState: ZahlungFormState = {
  errors: {},
  values: {} as ZahlungInput,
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

export function ZahlungForm({
  action,
  initialValues,
  buchungen,
  submitLabel,
  cancelHref,
}: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const values = { ...initialValues, ...state.values };
  const errors = state.errors;

  const [richtung, setRichtung] = useState(initialValues.richtung);
  const mitBuchung = richtung === "ausgehend";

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
        <h2 className="font-display text-lg font-semibold">Zahlung</h2>
        <p className="mt-1 text-sm text-muted">
          Eingehende Zahlungen kommen vom Kunden, ausgehende gehen an einen
          Dienstleister.
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="richtung" className={labelClass}>
              Richtung <span className="text-danger">*</span>
            </label>
            <select
              id="richtung"
              name="richtung"
              value={richtung}
              onChange={(event) => setRichtung(event.target.value)}
              className={`${inputClass} ${errors.richtung ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.richtung)}
            >
              {ZAHLUNGSRICHTUNGEN.map((option) => (
                <option key={option} value={option}>
                  {ZAHLUNGSRICHTUNG_LABEL[option]}
                </option>
              ))}
            </select>
            <FieldError message={errors.richtung} />
          </div>

          <div>
            <label htmlFor="zahlungsart" className={labelClass}>
              Zahlungsart <span className="text-danger">*</span>
            </label>
            <select
              id="zahlungsart"
              name="zahlungsart"
              defaultValue={values.zahlungsart}
              className={`${inputClass} ${errors.zahlungsart ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.zahlungsart)}
            >
              {ZAHLUNGSARTEN.map((art) => (
                <option key={art} value={art}>
                  {ZAHLUNGSART_LABEL[art]}
                </option>
              ))}
            </select>
            <FieldError message={errors.zahlungsart} />
          </div>

          <div>
            <label htmlFor="betrag" className={labelClass}>
              Betrag (€) <span className="text-danger">*</span>
            </label>
            <input
              id="betrag"
              name="betrag"
              inputMode="decimal"
              defaultValue={values.betrag}
              className={`${inputClass} tabular-nums ${errors.betrag ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.betrag)}
            />
            <FieldError message={errors.betrag} />
          </div>

          <div>
            <label htmlFor="faelligkeit" className={labelClass}>
              Fälligkeit
            </label>
            <input
              id="faelligkeit"
              name="faelligkeit"
              type="date"
              defaultValue={values.faelligkeit}
              className={`${inputClass} tabular-nums ${errors.faelligkeit ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.faelligkeit)}
            />
            <FieldError message={errors.faelligkeit} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="status" className={labelClass}>
              Status <span className="text-danger">*</span>
            </label>
            <select
              id="status"
              name="status"
              defaultValue={values.status}
              className={`${inputClass} ${errors.status ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.status)}
            >
              {ZAHLUNGSSTATUS.map((option) => (
                <option key={option} value={option}>
                  {ZAHLUNGSSTATUS_LABEL[option]}
                </option>
              ))}
            </select>
            <FieldError message={errors.status} />
          </div>

          {mitBuchung ? (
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
                Wird die Zahlung bezahlt, gilt auch die Buchung als bezahlt.
                Eine Buchung ist bezahlt, wenn alle ihre ausgehenden Zahlungen
                bezahlt sind.
              </p>
              <FieldError message={errors.buchungNr} />
            </div>
          ) : (
            <input type="hidden" name="buchungNr" value="" />
          )}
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
