"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  EVENTSTATUS_LABEL,
  erlaubteFolgestatus,
  type Eventstatus,
} from "@/lib/events";
import type { EventStatusState } from "@/app/events/actions";

type Action = (
  prev: EventStatusState,
  formData: FormData,
) => Promise<EventStatusState>;

const initialState: EventStatusState = {};

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:brightness-110 disabled:opacity-50"
    >
      {pending ? "Speichert …" : "Status ändern"}
    </button>
  );
}

export function EventStatusWechsel({
  action,
  aktuellerStatus,
}: {
  action: Action;
  aktuellerStatus: Eventstatus | string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const [status, setStatus] = useState(String(aktuellerStatus));
  const [bestaetigt, setBestaetigt] = useState(false);
  const geaendert = status !== String(aktuellerStatus);
  const optionen = erlaubteFolgestatus(aktuellerStatus as Eventstatus);

  return (
    <div>
      <form action={formAction} className="mt-3 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            name="status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30"
          >
            {optionen.map((option) => (
              <option key={option} value={option}>
                {EVENTSTATUS_LABEL[option]}
              </option>
            ))}
          </select>
          <SubmitButton disabled={!geaendert || !bestaetigt} />
          {geaendert && !bestaetigt ? (
            <span className="text-sm text-accent">
              Bitte zuerst bestätigen.
            </span>
          ) : null}
        </div>

        {geaendert ? (
          <label className="flex items-start gap-2 text-sm text-muted">
            <input
              type="checkbox"
              name="statusBestaetigt"
              checked={bestaetigt}
              onChange={(event) => setBestaetigt(event.target.checked)}
              className="mt-0.5 h-4 w-4 accent-accent"
            />
            <span>
              Sind Sie sicher, dass Sie den Status ändern wollen? Diese Aktion
              ist nicht rückgängig zu machen.
            </span>
          </label>
        ) : null}
      </form>

      {state.fehler ? (
        <p
          className="mt-3 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger"
          role="alert"
        >
          {state.fehler}
        </p>
      ) : null}
    </div>
  );
}
