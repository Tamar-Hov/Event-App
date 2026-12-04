"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import {
  AUFGABENARTEN,
  AUFGABENSTATUS,
  AUFGABENSTATUS_LABEL,
  NUTZERROLLEN,
  NUTZERROLLEN_LABEL,
  type AufgabeInput,
} from "@/lib/aufgaben";
import type { AufgabeFormState } from "@/app/events/aufgabe-actions";

export type NutzerOption = { nutzerNr: number; name: string; rolle: string };

type Props = {
  action: (prev: AufgabeFormState, formData: FormData) => Promise<AufgabeFormState>;
  initialValues: AufgabeInput;
  nutzer: NutzerOption[];
  submitLabel: string;
  cancelHref: string;
};

const initialState: AufgabeFormState = {
  errors: {},
  values: {} as AufgabeInput,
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

export function AufgabenForm({
  action,
  initialValues,
  nutzer,
  submitLabel,
  cancelHref,
}: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const values = { ...initialValues, ...state.values };
  const errors = state.errors;

  const [newNutzer, setNewNutzer] = useState(initialValues.verantwortlichNr === "");
  const [faelligkeitArt, setFaelligkeitArt] = useState<"datum" | "tage">(
    initialValues.tageVorEvent ? "tage" : "datum",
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
        <h2 className="font-display text-lg font-semibold">Aufgabe oder Termin</h2>
        <p className="mt-1 text-sm text-muted">
          Titel und Art festlegen. Termine wie Begehung, Briefing oder Eventtag
          sind Aufgaben mit der Art „Termin“.
        </p>

        <div className="mt-5 grid gap-5">
          <div className="sm:col-span-2">
            <label htmlFor="titel" className={labelClass}>
              Titel <span className="text-danger">*</span>
            </label>
            <input
              id="titel"
              name="titel"
              defaultValue={values.titel}
              placeholder="z. B. Location-Begehung"
              className={`${inputClass} ${errors.titel ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.titel)}
            />
            <FieldError message={errors.titel} />
          </div>

          <div>
            <label htmlFor="art" className={labelClass}>
              Art <span className="text-danger">*</span>
            </label>
            <select
              id="art"
              name="art"
              defaultValue={values.art}
              className={`${inputClass} ${errors.art ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.art)}
            >
              {AUFGABENARTEN.map((art) => (
                <option key={art} value={art}>
                  {art}
                </option>
              ))}
            </select>
            <FieldError message={errors.art} />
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
              {AUFGABENSTATUS.map((status) => (
                <option key={status} value={status}>
                  {AUFGABENSTATUS_LABEL[status]}
                </option>
              ))}
            </select>
            <FieldError message={errors.status} />
          </div>

          <div className="sm:col-span-2 rounded-xl border border-border bg-surface-muted/60 p-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setFaelligkeitArt("datum")}
                className={
                  faelligkeitArt === "datum"
                    ? "rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background"
                    : "rounded-full border border-border px-4 py-1.5 text-xs font-medium transition hover:border-accent hover:text-accent"
                }
              >
                Festes Datum
              </button>
              <button
                type="button"
                onClick={() => setFaelligkeitArt("tage")}
                className={
                  faelligkeitArt === "tage"
                    ? "rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background"
                    : "rounded-full border border-border px-4 py-1.5 text-xs font-medium transition hover:border-accent hover:text-accent"
                }
              >
                X Tage vor Event
              </button>
            </div>

            {faelligkeitArt === "datum" ? (
              <div className="mt-4">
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
                <input type="hidden" name="tageVorEvent" value="" />
                <FieldError message={errors.faelligkeit} />
              </div>
            ) : (
              <div className="mt-4">
                <label htmlFor="tageVorEvent" className={labelClass}>
                  Tage vor dem Event
                </label>
                <input
                  id="tageVorEvent"
                  name="tageVorEvent"
                  inputMode="numeric"
                  defaultValue={values.tageVorEvent}
                  placeholder="z. B. 21"
                  className={`${inputClass} tabular-nums ${errors.tageVorEvent ? errorInputClass : ""}`}
                  aria-invalid={Boolean(errors.tageVorEvent)}
                />
                <input type="hidden" name="faelligkeit" value="" />
                <FieldError message={errors.tageVorEvent} />
                <p className="mt-1 text-xs text-muted">
                  Das Datum wird aus dem Eventdatum berechnet und bei einer
                  Datumsänderung automatisch angepasst.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="font-display text-lg font-semibold">Verantwortlich</h2>
        <p className="mt-1 text-sm text-muted">
          Person wählen oder neu anlegen. Angelegte Personen stehen danach in
          jedem Event zur Auswahl.
        </p>

        <div className="mt-5 grid gap-5">
          <div>
            <label htmlFor="verantwortlichNr" className={labelClass}>
              Person
            </label>
            <select
              id="verantwortlichNr"
              name="verantwortlichNr"
              value={newNutzer ? "" : values.verantwortlichNr}
              onChange={(event) => setNewNutzer(event.target.value === "")}
              className={`${inputClass} ${errors.verantwortlichNr ? errorInputClass : ""}`}
            >
              <option value="">Neue Person</option>
              {nutzer.map((n) => (
                <option key={n.nutzerNr} value={n.nutzerNr}>
                  {n.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.verantwortlichNr} />
          </div>

          {newNutzer ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="verantwortlichName" className={labelClass}>
                  Name
                </label>
                <input
                  id="verantwortlichName"
                  name="verantwortlichName"
                  defaultValue={values.verantwortlichName}
                  className={`${inputClass} ${errors.verantwortlichName ? errorInputClass : ""}`}
                  aria-invalid={Boolean(errors.verantwortlichName)}
                />
                <FieldError message={errors.verantwortlichName} />
              </div>
              <div>
                <label htmlFor="verantwortlichRolle" className={labelClass}>
                  Rolle
                </label>
                <select
                  id="verantwortlichRolle"
                  name="verantwortlichRolle"
                  defaultValue={values.verantwortlichRolle}
                  className={`${inputClass} ${errors.verantwortlichRolle ? errorInputClass : ""}`}
                  aria-invalid={Boolean(errors.verantwortlichRolle)}
                >
                  <option value="">Bitte wählen</option>
                  {NUTZERROLLEN.map((rolle) => (
                    <option key={rolle} value={rolle}>
                      {NUTZERROLLEN_LABEL[rolle]}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.verantwortlichRolle} />
              </div>
            </div>
          ) : (
            <>
              <input type="hidden" name="verantwortlichName" value="" />
              <input type="hidden" name="verantwortlichRolle" value="" />
            </>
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
