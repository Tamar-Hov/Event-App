"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { DatumFormState } from "@/app/events/datum-actions";

type Action = (
  prev: DatumFormState,
  formData: FormData,
) => Promise<DatumFormState>;

const initialState: DatumFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:brightness-110 disabled:opacity-60"
    >
      {pending ? "Speichert …" : "Datum ändern"}
    </button>
  );
}

export function DatumAendernForm({
  action,
  aktuellesDatum,
}: {
  action: Action;
  aktuellesDatum: string;
}) {
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-3 flex flex-wrap items-end gap-3">
      <div>
        <label
          htmlFor="eventdatum"
          className="text-sm font-medium text-foreground"
        >
          Neues Datum
        </label>
        <input
          id="eventdatum"
          name="eventdatum"
          type="date"
          required
          defaultValue={aktuellesDatum}
          className="mt-1 rounded-lg border border-border bg-surface px-3 py-2 text-sm tabular-nums outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
      </div>
      <SubmitButton />
      {state.fehler ? (
        <p className="w-full text-sm text-danger" role="alert">
          {state.fehler}
        </p>
      ) : null}
    </form>
  );
}
