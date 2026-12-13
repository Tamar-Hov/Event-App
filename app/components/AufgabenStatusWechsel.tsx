"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  AUFGABENSTATUS_LABEL,
  erlaubteFolgeAufgabenstatus,
  type Aufgabenstatus,
} from "@/lib/aufgaben";
import type { AufgabeStatusState } from "@/app/events/aufgabe-actions";

type Action = (
  prev: AufgabeStatusState,
  formData: FormData,
) => Promise<AufgabeStatusState>;

const initialState: AufgabeStatusState = {};

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="rounded-full border border-border px-3 py-1 text-[11px] font-medium text-muted transition hover:border-accent hover:text-accent disabled:opacity-50"
    >
      {pending ? "…" : "Status ändern"}
    </button>
  );
}

export function AufgabenStatusWechsel({
  action,
  aktuellerStatus,
}: {
  action: Action;
  aktuellerStatus: Aufgabenstatus | string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const [status, setStatus] = useState(String(aktuellerStatus));
  const [bestaetigt, setBestaetigt] = useState(false);
  const geaendert = status !== String(aktuellerStatus);
  const optionen = erlaubteFolgeAufgabenstatus(aktuellerStatus as Aufgabenstatus);

  return (
    <div>
      <form action={formAction} className="mt-2 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            name="status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-lg border border-border bg-surface px-2 py-1 text-xs outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30"
          >
            {optionen.map((option) => (
              <option key={option} value={option}>
                {AUFGABENSTATUS_LABEL[option]}
              </option>
            ))}
          </select>
          <SubmitButton disabled={!geaendert || !bestaetigt} />
        </div>

        {geaendert ? (
          <label className="flex items-start gap-2 text-[11px] text-muted">
            <input
              type="checkbox"
              name="statusBestaetigt"
              checked={bestaetigt}
              onChange={(event) => setBestaetigt(event.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 accent-accent"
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
          className="mt-2 rounded-lg bg-danger-soft px-3 py-2 text-[11px] text-danger"
          role="alert"
        >
          {state.fehler}
        </p>
      ) : null}
    </div>
  );
}
