"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  AUFGABENSTATUS,
  inputFromFormData,
  validateAufgabeInput,
  type AufgabeFieldErrors,
  type AufgabeInput,
  type Aufgabenstatus,
} from "@/lib/aufgaben";
import { createAufgabe, updateAufgabeStatus } from "@/lib/event-data";

export type AufgabeFormState = {
  errors: AufgabeFieldErrors;
  values: AufgabeInput;
  message?: string;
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
  formData: FormData,
): Promise<void> {
  const status = String(formData.get("status") ?? "");
  if (!AUFGABENSTATUS.includes(status as Aufgabenstatus)) return;
  await updateAufgabeStatus(aufgabeNr, status as Aufgabenstatus);
  revalidatePath(`/events/${eventNr}`);
}
