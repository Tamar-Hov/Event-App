"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  BUCHUNGSSTATUS,
  BUCHUNGSSTATUS_LABEL,
  type Buchungsstatus,
} from "@/lib/buchungen";
import type { BuchungStatusState } from "@/app/events/buchung-actions";

type Action = (
  prev: BuchungStatusState,
  formData: FormData,
) => Promise<BuchungStatusState>;

const initialState: BuchungStatusState = {};

function StatusButton({
  label,
  value,
  bestaetigt,
}: {
  label: string;
  value: string;
  bestaetigt?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name="status"
      value={value}
      disabled={pending}
      title={`Status auf „${label}“ setzen`}
      className={
        bestaetigt
          ? "rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-accent-contrast transition hover:brightness-110 disabled:opacity-60"
          : "rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-muted transition hover:border-accent hover:text-accent disabled:opacity-60"
      }
    >
      {bestaetigt ? `Trotzdem „${label}“ setzen` : label}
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

  return (
    <div>
      <div className="mt-2 flex flex-wrap gap-1">
        {BUCHUNGSSTATUS.map((option) => {
          if (option === aktuellerStatus) return null;
          return (
            <form key={option} action={formAction}>
              <StatusButton
                label={BUCHUNGSSTATUS_LABEL[option]}
                value={option}
              />
            </form>
          );
        })}
      </div>

      {state.warnung ? (
        <div
          className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-xs text-accent"
          role="alert"
        >
          <p>{state.warnung}</p>
          <form action={formAction} className="mt-2">
            <input type="hidden" name="bestaetigt" value="1" />
            <StatusButton
              label={
                BUCHUNGSSTATUS_LABEL[
                  (state.zielStatus ?? "") as Buchungsstatus
                ] ?? state.zielStatus ?? ""
              }
              value={state.zielStatus ?? ""}
              bestaetigt
            />
          </form>
        </div>
      ) : null}
    </div>
  );
}
