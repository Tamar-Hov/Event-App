"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  AUFGABENSTATUS,
  inputFromFormData,
  istAufgabenstatusRueckschritt,
  validateAufgabeInput,
  type AufgabeFieldErrors,
  type AufgabeInput,
  type Aufgabenstatus,
} from "@/lib/aufgaben";
import {
  createAufgabe,
  getAufgabeStatus,
  updateAufgabeStatus,
} from "@/lib/event-data";

export type AufgabeFormState = {
  errors: AufgabeFieldErrors;
  values: AufgabeInput;
  message?: string;
};

export type AufgabeStatusState = {
  fehler?: string;
};

export async function createAufgabeAction(
  eventNr: number,
  _prev: AufgabeFormState,
  formData: FormData,
): Promise<AufgabeFormState> {
  const values = inputFromFormData(formData);
  const result = validateAufgabeInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  try {
    await createAufgabe(eventNr, result.value);
  } catch {
    return {
      errors: {},
      values,
      message:
        "Die Aufgabe konnte nicht gespeichert werden. Bitte erneut versuchen.",
    };
  }

  revalidatePath(`/events/${eventNr}`);
  redirect(`/events/${eventNr}?aufgabe=1`);
}

export async function updateAufgabeStatusAction(
  eventNr: number,
  aufgabeNr: number,
  _prev: AufgabeStatusState,
  formData: FormData,
): Promise<AufgabeStatusState> {
  const status = String(formData.get("status") ?? "");
  if (!AUFGABENSTATUS.includes(status as Aufgabenstatus)) return {};

  const aktuellerStatus = await getAufgabeStatus(aufgabeNr);
  if (!aktuellerStatus) return {};

  // Status nur vorwärts.
  if (istAufgabenstatusRueckschritt(aktuellerStatus, status as Aufgabenstatus)) {
    return {
      fehler: "Der Status kann nicht auf einen früheren Wert gesetzt werden.",
    };
  }

  // Bewusste Bestätigung bei jeder Statusänderung.
  if (status !== aktuellerStatus && formData.get("statusBestaetigt") === null) {
    return {
      fehler:
        "Bitte bestätigen Sie die Statusänderung. Sie kann nicht rückgängig gemacht werden.",
    };
  }

  await updateAufgabeStatus(aufgabeNr, status as Aufgabenstatus);
  revalidatePath(`/events/${eventNr}`);
  return {};
}
