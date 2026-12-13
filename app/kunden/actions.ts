"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  inputFromFormData,
  validateKundeInput,
  type KundeFieldErrors,
  type KundeInput,
} from "@/lib/kunden";
import { createKunde, updateKunde } from "@/lib/event-data";

export type KundeFormState = {
  errors: KundeFieldErrors;
  values: KundeInput;
  message?: string;
};

export async function createKundeAction(
  _prev: KundeFormState,
  formData: FormData,
): Promise<KundeFormState> {
  const values = inputFromFormData(formData);
  const result = validateKundeInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  let kundeNr: number;
  try {
    const created = await createKunde(result.value);
    kundeNr = created.kundeNr;
  } catch {
    return {
      errors: {},
      values,
      message:
        "Der Kunde konnte nicht gespeichert werden. Bitte erneut versuchen.",
    };
  }

  revalidatePath("/kunden");
  redirect(`/kunden/${kundeNr}?gespeichert=1`);
}

export async function updateKundeAction(
  kundeNr: number,
  _prev: KundeFormState,
  formData: FormData,
): Promise<KundeFormState> {
  const values = inputFromFormData(formData);
  const result = validateKundeInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  try {
    await updateKunde(kundeNr, result.value);
  } catch {
    return {
      errors: {},
      values,
      message: "Die Änderungen konnten nicht gespeichert werden.",
    };
  }

  revalidatePath("/kunden");
  revalidatePath(`/kunden/${kundeNr}`);
  redirect(`/kunden/${kundeNr}?gespeichert=1`);
}
