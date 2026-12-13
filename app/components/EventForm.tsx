"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { Check, Info } from "lucide-react";
import {
  EVENTSTATUS,
  EVENTSTATUS_LABEL,
  EVENTTYPEN,
  EVENTTYP_LABEL,
  type EventInput,
} from "@/lib/events";
import { UEBERNAHME_PRUEFPUNKTE } from "@/lib/kunden";
import { formatDate } from "@/lib/format";
import type { FormState } from "@/app/events/actions";

export type KundeOption = {
  kundeNr: number;
  name: string;
  kontakt: string | null;
  wiederkehrend: boolean;
};

type Props = {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  initialValues: EventInput;
  kunden: KundeOption[];
  submitLabel: string;
  cancelHref: string;
  /** Datum ist fest (Bearbeiten): nur Anzeige, geändert wird über "Datum ändern". */
  datumFest?: boolean;
  /** Kunde ist fest (Bearbeiten): kein Auswahlfeld, der Kunde steht oben bei den Eckdaten. */
  kundeFest?: boolean;
  /** Status ist fest (Bearbeiten): wird oben auf der Seite geändert, nicht hier. */
  statusFest?: boolean;
};

const initialState: FormState = {
  errors: {},
  values: {} as EventInput,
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

export function EventForm({
  action,
  initialValues,
  kunden,
  submitLabel,
  cancelHref,
  datumFest = false,
  kundeFest = false,
  statusFest = false,
}: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const values = { ...initialValues, ...state.values };
  const errors = state.errors;

  const [kundeWahl, setKundeWahl] = useState(initialValues.kundeNr);
  const newKunde = kundeWahl === "";
  const gewaehlterKunde = kunden.find((k) => String(k.kundeNr) === kundeWahl);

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

      {kundeFest ? (
        <input type="hidden" name="kundeNr" value={initialValues.kundeNr} />
      ) : (
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="font-display text-lg font-semibold">Kunde</h2>
          <p className="mt-1 text-sm text-muted">
            Vorhandenen Kunden wählen oder einen neuen anlegen.
          </p>

          <div className="mt-5 grid gap-5">
            <div>
              <label htmlFor="kundeNr" className={labelClass}>
                Kunde
              </label>
              <select
                id="kundeNr"
                name="kundeNr"
                value={kundeWahl}
                onChange={(event) => setKundeWahl(event.target.value)}
                className={`${inputClass} ${errors.kundeNr ? errorInputClass : ""}`}
              >
                <option value="">Neuer Kunde</option>
                {kunden.map((kunde) => (
                  <option key={kunde.kundeNr} value={kunde.kundeNr}>
                    {kunde.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.kundeNr} />
            </div>

            {newKunde ? (
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="kundeName" className={labelClass}>
                    Name <span className="text-danger">*</span>
                  </label>
                  <input
                    id="kundeName"
                    name="kundeName"
                    defaultValue={values.kundeName}
                    className={`${inputClass} ${errors.kundeName ? errorInputClass : ""}`}
                    aria-invalid={Boolean(errors.kundeName)}
                  />
                  <FieldError message={errors.kundeName} />
                </div>
                <div>
                  <label htmlFor="kundeKontakt" className={labelClass}>
                    Kontakt
                  </label>
                  <input
                    id="kundeKontakt"
                    name="kundeKontakt"
                    defaultValue={values.kundeKontakt}
                    placeholder="Telefon oder E-Mail"
                    className={inputClass}
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-foreground sm:col-span-2">
                  <input
                    type="checkbox"
                    name="kundeWiederkehrend"
                    defaultChecked={values.kundeWiederkehrend}
                    className="h-4 w-4 rounded border-border accent-[var(--accent)]"
                  />
                  Wiederkehrender Kunde
                </label>
              </div>
            ) : (
              <div className="rounded-xl border border-accent/40 bg-accent-soft/50 p-4">
                <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                  <Info aria-hidden className="h-4 w-4 text-accent" />
                  Vor der Übernahme prüfen
                </p>
                <p className="mt-1 text-xs text-muted">
                  Für dieses Event mit dem Kunden abstimmen:
                </p>
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground">
                  {UEBERNAHME_PRUEFPUNKTE.map((punkt) => (
                    <li key={punkt} className="flex items-center gap-1.5">
                      <Check aria-hidden className="h-3.5 w-3.5 text-accent" />
                      {punkt}
                    </li>
                  ))}
                </ul>
                {gewaehlterKunde?.kontakt ? (
                  <p className="mt-2 text-xs text-muted">
                    Kontakt: {gewaehlterKunde.kontakt}
                  </p>
                ) : null}
                {gewaehlterKunde?.wiederkehrend ? (
                  <p className="mt-1 text-xs text-accent">
                    Wiederkehrender Kunde
                  </p>
                ) : null}
                <input type="hidden" name="kundeName" value="" />
              </div>
            )}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="font-display text-lg font-semibold">Event</h2>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="bezeichnung" className={labelClass}>
              Bezeichnung <span className="text-danger">*</span>
            </label>
            <input
              id="bezeichnung"
              name="bezeichnung"
              defaultValue={values.bezeichnung}
              placeholder="z. B. Jahrestagung 2026"
              className={`${inputClass} ${errors.bezeichnung ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.bezeichnung)}
            />
            <FieldError message={errors.bezeichnung} />
          </div>

          <div>
            <label htmlFor="eventtyp" className={labelClass}>
              Eventtyp <span className="text-danger">*</span>
            </label>
            <select
              id="eventtyp"
              name="eventtyp"
              defaultValue={values.eventtyp}
              className={`${inputClass} ${errors.eventtyp ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.eventtyp)}
            >
              <option value="">Bitte wählen</option>
              {EVENTTYPEN.map((typ) => (
                <option key={typ} value={typ}>
                  {EVENTTYP_LABEL[typ]}
                </option>
              ))}
            </select>
            <FieldError message={errors.eventtyp} />
          </div>

          <div>
            {datumFest ? (
              <>
                <span className={labelClass}>Datum</span>
                <p className="mt-1 text-sm tabular-nums text-foreground">
                  {values.eventdatum
                    ? formatDate(new Date(`${values.eventdatum}T00:00:00`))
                    : "—"}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Ändern über die Karte „Datum ändern“.
                </p>
                <input
                  type="hidden"
                  name="eventdatum"
                  value={values.eventdatum}
                />
              </>
            ) : (
              <>
                <label htmlFor="eventdatum" className={labelClass}>
                  Datum <span className="text-danger">*</span>
                </label>
                <input
                  id="eventdatum"
                  name="eventdatum"
                  type="date"
                  defaultValue={values.eventdatum}
                  className={`${inputClass} ${errors.eventdatum ? errorInputClass : ""}`}
                  aria-invalid={Boolean(errors.eventdatum)}
                />
                <FieldError message={errors.eventdatum} />
              </>
            )}
          </div>

          <div>
            <label htmlFor="gaestezahl" className={labelClass}>
              Gästezahl <span className="text-danger">*</span>
            </label>
            <input
              id="gaestezahl"
              name="gaestezahl"
              inputMode="numeric"
              defaultValue={values.gaestezahl}
              className={`${inputClass} tabular-nums ${errors.gaestezahl ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.gaestezahl)}
            />
            <FieldError message={errors.gaestezahl} />
          </div>

          <div>
            <label htmlFor="gesamtbudget" className={labelClass}>
              Gesamtbudget (€) <span className="text-danger">*</span>
            </label>
            <input
              id="gesamtbudget"
              name="gesamtbudget"
              inputMode="decimal"
              defaultValue={values.gesamtbudget}
              className={`${inputClass} tabular-nums ${errors.gesamtbudget ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.gesamtbudget)}
            />
            <FieldError message={errors.gesamtbudget} />
          </div>

          {statusFest ? (
            <input type="hidden" name="status" value={initialValues.status} />
          ) : (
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
                {EVENTSTATUS.map((status) => (
                  <option key={status} value={status}>
                    {EVENTSTATUS_LABEL[status]}
                  </option>
                ))}
              </select>
              <FieldError message={errors.status} />
            </div>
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
