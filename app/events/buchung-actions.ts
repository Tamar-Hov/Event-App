"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  BUCHUNGSSTATUS,
  inputFromFormData,
  validateBuchungInput,
  type BuchungFieldErrors,
  type BuchungInput,
  type Buchungsstatus,
} from "@/lib/buchungen";
import { createBuchung, updateBuchungStatus } from "@/lib/event-data";

export type BuchungFormState = {
  errors: BuchungFieldErrors;
  values: BuchungInput;
  message?: string;
};

export async function createBuchungAction(
  eventNr: number,
  _prev: BuchungFormState,
  formData: FormData,
): Promise<BuchungFormState> {
  const values = inputFromFormData(formData);
  const result = validateBuchungInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  try {
    await createBuchung(eventNr, result.value);
  } catch {
    return {
      errors: {},
      values,
      message:
        "Die Buchung konnte nicht gespeichert werden. Bitte erneut versuchen.",
    };
  }

  revalidatePath(`/events/${eventNr}`);
  redirect(`/events/${eventNr}?buchung=1`);
}

export async function updateBuchungStatusAction(
  eventNr: number,
  buchungNr: number,
  formData: FormData,
): Promise<void> {
  const status = String(formData.get("status") ?? "");
  if (!BUCHUNGSSTATUS.includes(status as Buchungsstatus)) return;
  await updateBuchungStatus(buchungNr, status as Buchungsstatus);
  revalidatePath(`/events/${eventNr}`);
}
