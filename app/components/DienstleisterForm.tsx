"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { GEWERKE } from "@/lib/buchungen";
import {
  normalisiereGewerk,
  sortiereGewerke,
  validateGewerkName,
} from "@/lib/gewerke";
import {
  BEWERTUNG_LABEL,
  BEWERTUNG_MAX,
  BEWERTUNG_MIN,
  gewerkeListe,
  type DienstleisterInput,
} from "@/lib/dienstleister";
import type { DienstleisterFormState } from "@/app/dienstleister/actions";

type Props = {
  action: (
    prev: DienstleisterFormState,
    formData: FormData,
  ) => Promise<DienstleisterFormState>;
  initialValues: DienstleisterInput;
  /** Auswahlliste: Standard-Gewerke plus bereits verwendete eigene. */
  gewerkeOptionen: string[];
  submitLabel: string;
  cancelHref: string;
};

const initialState: DienstleisterFormState = {
  errors: {},
  values: {} as DienstleisterInput,
};

const bewertungen = Array.from(
  { length: BEWERTUNG_MAX - BEWERTUNG_MIN + 1 },
  (_, i) => BEWERTUNG_MIN + i,
);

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

export function DienstleisterForm({
  action,
  initialValues,
  gewerkeOptionen,
  submitLabel,
  cancelHref,
}: Props) {
  const [state, formAction] = useActionState(action, initialState);
  const values = { ...initialValues, ...state.values };
  const errors = state.errors;

  const initialAuswahl = gewerkeListe(initialValues.gewerke);
  const [ausgewaehlt, setAusgewaehlt] = useState<Set<string>>(
    () => new Set(initialAuswahl),
  );
  const [optionen, setOptionen] = useState<string[]>(() =>
    sortiereGewerke([...gewerkeOptionen, ...initialAuswahl], GEWERKE),
  );
  const [neuesGewerk, setNeuesGewerk] = useState("");
  const [neuFehler, setNeuFehler] = useState<string | null>(null);

  function toggle(gewerk: string) {
    setAusgewaehlt((prev) => {
      const next = new Set(prev);
      if (next.has(gewerk)) next.delete(gewerk);
      else next.add(gewerk);
      return next;
    });
  }

  function gewerkHinzufuegen() {
    const fehler = validateGewerkName(neuesGewerk);
    if (fehler) {
      setNeuFehler(fehler);
      return;
    }
    const name = normalisiereGewerk(neuesGewerk);
    const vorhanden = optionen.find(
      (gewerk) => gewerk.toLowerCase() === name.toLowerCase(),
    );
    const ziel = vorhanden ?? name;
    if (!vorhanden) {
      setOptionen((prev) => sortiereGewerke([...prev, name], GEWERKE));
    }
    setAusgewaehlt((prev) => new Set(prev).add(ziel));
    setNeuesGewerk("");
    setNeuFehler(null);
  }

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
          Kontakt und Gewerke pflegen. Diese Angaben stehen in jedem Event zur
          Auswahl.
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
              placeholder="z. B. Fotostudio Licht"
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

          <fieldset className="sm:col-span-2">
            <legend className={labelClass}>Gewerke</legend>
            <p className="mt-1 text-xs text-muted">
              Mehrfachauswahl möglich. Eigene Gewerke lassen sich unten
              hinzufügen und stehen danach auch beim Buchen zur Auswahl.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {optionen.map((gewerk) => (
                <label
                  key={gewerk}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-sm transition hover:border-accent has-[:checked]:border-accent has-[:checked]:bg-accent-soft has-[:checked]:text-accent"
                >
                  <input
                    type="checkbox"
                    name="gewerke"
                    value={gewerk}
                    checked={ausgewaehlt.has(gewerk)}
                    onChange={() => toggle(gewerk)}
                    className="accent-[var(--accent)]"
                  />
                  {gewerk}
                </label>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-end gap-2">
              <div className="min-w-[12rem] flex-1">
                <label
                  htmlFor="neuesGewerk"
                  className="text-xs font-medium text-muted"
                >
                  Neues Gewerk
                </label>
                <input
                  id="neuesGewerk"
                  value={neuesGewerk}
                  onChange={(event) => {
                    setNeuesGewerk(event.target.value);
                    if (neuFehler) setNeuFehler(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      gewerkHinzufuegen();
                    }
                  }}
                  placeholder="z. B. Feuerwerk"
                  className={inputClass}
                />
              </div>
              <button
                type="button"
                onClick={gewerkHinzufuegen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:border-accent hover:text-accent"
              >
                Hinzufügen
              </button>
            </div>
            <FieldError message={neuFehler} />
            <FieldError message={errors.gewerke} />
          </fieldset>

          <div>
            <label htmlFor="bewertung" className={labelClass}>
              Bewertung
            </label>
            <select
              id="bewertung"
              name="bewertung"
              defaultValue={values.bewertung}
              className={`${inputClass} ${errors.bewertung ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.bewertung)}
            >
              <option value="">Keine Bewertung</option>
              {bewertungen.map((wert) => (
                <option key={wert} value={wert}>
                  {BEWERTUNG_LABEL[wert]}
                </option>
              ))}
            </select>
            <FieldError message={errors.bewertung} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <h2 className="font-display text-lg font-semibold">
          Bedingungen &amp; Notizen
        </h2>
        <p className="mt-1 text-sm text-muted">
          Zahlungs- und Stornobedingungen festhalten. Sie gelten für die
          Buchungen dieses Dienstleisters.
        </p>

        <div className="mt-5 grid gap-5">
          <div>
            <label htmlFor="zahlungsbedingungen" className={labelClass}>
              Zahlungsbedingungen
            </label>
            <textarea
              id="zahlungsbedingungen"
              name="zahlungsbedingungen"
              rows={3}
              defaultValue={values.zahlungsbedingungen}
              placeholder="z. B. 30 % Anzahlung, Rest 14 Tage vor dem Event"
              className={`${inputClass} ${errors.zahlungsbedingungen ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.zahlungsbedingungen)}
            />
            <FieldError message={errors.zahlungsbedingungen} />
          </div>

          <div>
            <label htmlFor="stornobedingungen" className={labelClass}>
              Stornobedingungen
            </label>
            <textarea
              id="stornobedingungen"
              name="stornobedingungen"
              rows={3}
              defaultValue={values.stornobedingungen}
              placeholder="z. B. bis 3 Monate vorher kostenfrei, danach 50 %"
              className={`${inputClass} ${errors.stornobedingungen ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.stornobedingungen)}
            />
            <FieldError message={errors.stornobedingungen} />
          </div>

          <div>
            <label htmlFor="notiz" className={labelClass}>
              Notiz
            </label>
            <textarea
              id="notiz"
              name="notiz"
              rows={3}
              defaultValue={values.notiz}
              placeholder="z. B. Stammdienstleister, immer pünktlich"
              className={`${inputClass} ${errors.notiz ? errorInputClass : ""}`}
              aria-invalid={Boolean(errors.notiz)}
            />
            <FieldError message={errors.notiz} />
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
