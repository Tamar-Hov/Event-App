"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  BUCHUNGSSTATUS,
  BUCHUNGSSTATUS_LABEL,
  type BuchungInput,
} from "@/lib/buchungen";
import { ZUSATZLEISTUNG_GRENZE } from "@/lib/budget";
import type { BuchungFormState } from "@/app/events/buchung-actions";

export type DienstleisterOption = { dienstleisterNr: number; name: string };

type Props = {
  action: (prev: BuchungFormState, formData: FormData) => Promise<BuchungFormState>;
  initialValues: BuchungInput;
  dienstleister: DienstleisterOption[];
  /** Auswahlliste der Gewerke (Standard plus eigene). */
  gewerke: string[];
  submitLabel: string;
  cancelHref: string;
  /** BR3: erst ab zu 100 % verplantem Budget werden Zusatzleistungen angeboten. */
  budgetVerbraucht: boolean;
};

const initialState: BuchungFormState = {
  errors: {},
  values: {} as BuchungInput,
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

export function BuchungForm({
  action,
  initialValues,
  dienstleister,
  gewerke,
  submitLabel,
  cancelHref,
  budgetVerbraucht,
}: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const values = { ...initialValues, ...state.values };
  const errors = state.errors;

  const [dienstleisterWahl, setDienstleisterWahl] = useState(
    initialValues.dienstleisterNr,
  );
  const newDienstleister = dienstleisterWahl === "";
  const [istZusatzleistung, setIstZusatzleistung] = useState(
    initialValues.istZusatzleistung,
  );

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
        <h2 className="font-display text-lg font-semibold">Dienstleister</h2>
        <p className="mt-1 text-sm text-muted">
          Bestehenden Dienstleister wählen oder einen neuen anlegen. Angelegte
          Dienstleister stehen danach in jedem Event zur Auswahl.
        </p>

        <div className="mt-5 grid gap-5">
          <div>
            <label htmlFor="dienstleisterNr" className={labelClass}>
              Dienstleister
            </label>
            <select
              id="dienstleisterNr"
              name="dienstleisterNr"
              value={dienstleisterWahl}
              onChange={(event) => setDienstleisterWahl(event.target.value)}
              className={`${inputClass} ${errors.dienstleisterNr ? errorInputClass : ""}`}
            >
              <option value="">Neuer Dienstleister</option>
              {dienstleister.map((d) => (
                <option key={d.dienstleisterNr} value={d.dienstleisterNr}>
                  {d.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.dienstleisterNr} />
          </div>

          {newDienstleister ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="dienstleisterName" className={labelClass}>
                  Name <span className="text-danger">*</span>
                </label>
                <input
                  id="dienstleisterName"
                  name="dienstleisterName"
                  defaultValue={values.dienstleisterName}
                  className={`${inputClass} ${errors.dienstleisterName ? errorInputClass : ""}`}
                  aria-invalid={Boolean(errors.dienstleisterName)}
                />
                <FieldError message={errors.dienstleisterName} />
              </div>
              <div>
                <label htmlFor="dienstleisterKontakt" className={labelClass}>
                  Kontakt
                </label>
                <input
                  id="dienstleisterKontakt"
                  name="dienstleisterKontakt"
                  defaultValue={values.dienstleisterKontakt}
                  placeholder="Telefon oder E-Mail"
                  className={inputClass}
                />
              </div>
            </div>
          ) : (
            <input type="hidden" name="dienstleisterName" value="" />
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="font-display text-lg font-semibold">Buchung</h2>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="gewerk" className={labelClass}>
              Gewerk <span className="text-danger">*</span>
            </label>
            <select
              id="gewerk"
              name="gewerk"
              defaultValue={values.gewerk}
              className={`${inputClass} ${errors.gewerk ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.gewerk)}
            >
              <option value="">Bitte wählen</option>
              {gewerke.map((gewerk) => (
                <option key={gewerk} value={gewerk}>
                  {gewerk}
                </option>
              ))}
            </select>
            <FieldError message={errors.gewerk} />
          </div>

          <div>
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
              {BUCHUNGSSTATUS.map((status) => (
                <option key={status} value={status}>
                  {BUCHUNGSSTATUS_LABEL[status]}
                </option>
              ))}
            </select>
            <FieldError message={errors.status} />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="vereinbarteLeistung" className={labelClass}>
              Vereinbarte Leistung <span className="text-danger">*</span>
            </label>
            <input
              id="vereinbarteLeistung"
              name="vereinbarteLeistung"
              defaultValue={values.vereinbarteLeistung}
              placeholder="z. B. Buffet für 120 Gäste"
              className={`${inputClass} ${errors.vereinbarteLeistung ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.vereinbarteLeistung)}
            />
            <FieldError message={errors.vereinbarteLeistung} />
          </div>

          <div>
            <label htmlFor="vereinbarteMenge" className={labelClass}>
              Menge
            </label>
            <input
              id="vereinbarteMenge"
              name="vereinbarteMenge"
              defaultValue={values.vereinbarteMenge}
              placeholder="z. B. 1 Buffet"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="preis" className={labelClass}>
              Preis (€) <span className="text-danger">*</span>
            </label>
            <input
              id="preis"
              name="preis"
              inputMode="decimal"
              defaultValue={values.preis}
              className={`${inputClass} tabular-nums ${errors.preis ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.preis)}
            />
            <FieldError message={errors.preis} />
          </div>

          {budgetVerbraucht ? (
            <div className="sm:col-span-2 rounded-xl border border-border bg-surface-muted/60 p-4">
              <p className="text-sm font-medium text-foreground">
                Möchten Sie Zusatzleistungen hinzufügen?
              </p>
              <label className="mt-3 flex items-start gap-3">
                <input
                  type="checkbox"
                  name="istZusatzleistung"
                  checked={istZusatzleistung}
                  onChange={(event) => setIstZusatzleistung(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-accent"
                />
                <span>
                  <span className="text-sm font-medium text-foreground">
                    Zusatzleistung
                  </span>
                  <span className="mt-1 block text-sm text-muted">
                    Bis {ZUSATZLEISTUNG_GRENZE} € Zusatzleistungen pro Event
                    entscheidet die Inhaberin selbst, darüber ist die Zustimmung
                    des Kunden nötig.
                  </span>
                </span>
              </label>

              {istZusatzleistung ? (
                <label className="mt-3 flex items-start gap-3 border-t border-border pt-3">
                  <input
                    type="checkbox"
                    name="kundenFreigabe"
                    defaultChecked={values.kundenFreigabe}
                    className="mt-0.5 h-4 w-4 accent-accent"
                  />
                  <span>
                    <span className="text-sm font-medium text-foreground">
                      Kunde hat zugestimmt
                    </span>
                    <span className="mt-1 block text-sm text-muted">
                      Erst ab mehr als {ZUSATZLEISTUNG_GRENZE} € Zusatzleistungen
                      pro Event erforderlich.
                    </span>
                  </span>
                </label>
              ) : (
                <input type="hidden" name="kundenFreigabe" value="" />
              )}
              <FieldError message={errors.kundenFreigabe} />
            </div>
          ) : null}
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
