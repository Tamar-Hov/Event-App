"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  inputFromFormData,
  validateDienstleisterInput,
  type DienstleisterFieldErrors,
  type DienstleisterInput,
} from "@/lib/dienstleister";
import { createDienstleister, updateDienstleister } from "@/lib/event-data";

export type DienstleisterFormState = {
  errors: DienstleisterFieldErrors;
  values: DienstleisterInput;
  message?: string;
};

export async function createDienstleisterAction(
  _prev: DienstleisterFormState,
  formData: FormData,
): Promise<DienstleisterFormState> {
  const values = inputFromFormData(formData);
  const result = validateDienstleisterInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  let dienstleisterNr: number;
  try {
    const created = await createDienstleister(result.value);
    dienstleisterNr = created.dienstleisterNr;
  } catch {
    return {
      errors: {},
      values,
      message:
        "Der Dienstleister konnte nicht gespeichert werden. Bitte erneut versuchen.",
    };
  }

  revalidatePath("/dienstleister");
  redirect(`/dienstleister/${dienstleisterNr}?gespeichert=1`);
}

export async function updateDienstleisterAction(
  dienstleisterNr: number,
  _prev: DienstleisterFormState,
  formData: FormData,
): Promise<DienstleisterFormState> {
  const values = inputFromFormData(formData);
  const result = validateDienstleisterInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  try {
    await updateDienstleister(dienstleisterNr, result.value);
  } catch {
    return {
      errors: {},
      values,
      message: "Die Änderungen konnten nicht gespeichert werden.",
    };
  }

  revalidatePath("/dienstleister");
  revalidatePath(`/dienstleister/${dienstleisterNr}`);
  redirect(`/dienstleister/${dienstleisterNr}?gespeichert=1`);
}
