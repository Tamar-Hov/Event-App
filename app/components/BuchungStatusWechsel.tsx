"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  BUCHUNGSSTATUS_LABEL,
  erlaubteFolgeBuchungsstatus,
  type Buchungsstatus,
} from "@/lib/buchungen";
import type { BuchungStatusState } from "@/app/events/buchung-actions";

type Action = (
  prev: BuchungStatusState,
  formData: FormData,
) => Promise<BuchungStatusState>;

const initialState: BuchungStatusState = {};

function SubmitButton({
  label,
  disabled,
  primary,
}: {
  label: string;
  disabled?: boolean;
  primary?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={
        primary
          ? "rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-accent-contrast transition hover:brightness-110 disabled:opacity-60"
          : "rounded-full border border-border px-3 py-1 text-[11px] font-medium text-muted transition hover:border-accent hover:text-accent disabled:opacity-50"
      }
    >
      {pending ? "…" : label}
    </button>
  );
}

export function BuchungStatusWechsel({
  action,
  aktuellerStatus,
}: {
  action: Action;
  aktuellerStatus: Buchungsstatus | string;
}) {
  const [state, formAction] = useActionState(action, initialState);
  const [status, setStatus] = useState(String(aktuellerStatus));
  const [bestaetigt, setBestaetigt] = useState(false);
  const geaendert = status !== String(aktuellerStatus);
  const optionen = erlaubteFolgeBuchungsstatus(aktuellerStatus as Buchungsstatus);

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
                {BUCHUNGSSTATUS_LABEL[option]}
              </option>
            ))}
          </select>
          <SubmitButton
            label="Status ändern"
            disabled={!geaendert || !bestaetigt}
          />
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

      {state.warnung ? (
        <div
          className="mt-2 rounded-lg bg-accent-soft px-3 py-2 text-[11px] text-accent"
          role="alert"
        >
          <p>{state.warnung}</p>
          <form action={formAction} className="mt-2">
            <input type="hidden" name="status" value={state.zielStatus ?? ""} />
            <input type="hidden" name="bestaetigt" value="1" />
            <input type="hidden" name="statusBestaetigt" value="1" />
            <SubmitButton
              label={`Trotzdem „${
                BUCHUNGSSTATUS_LABEL[
                  (state.zielStatus ?? "") as Buchungsstatus
                ] ?? state.zielStatus ?? ""
              }“ setzen`}
              primary
            />
          </form>
        </div>
      ) : null}
    </div>
  );
}
