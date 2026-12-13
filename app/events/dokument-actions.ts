"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  inputFromFormData,
  validateDokumentInput,
  type DokumentFieldErrors,
  type DokumentInput,
} from "@/lib/dokumente";
import { createDokument } from "@/lib/event-data";

export type DokumentFormState = {
  errors: DokumentFieldErrors;
  values: DokumentInput;
  message?: string;
};

export async function createDokumentAction(
  eventNr: number,
  _prev: DokumentFormState,
  formData: FormData,
): Promise<DokumentFormState> {
  const values = inputFromFormData(formData);
  const result = validateDokumentInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  try {
    await createDokument(eventNr, result.value);
  } catch {
    return {
      errors: {},
      values,
      message:
        "Das Dokument konnte nicht gespeichert werden. Bitte erneut versuchen.",
    };
  }

  revalidatePath("/");
  revalidatePath(`/events/${eventNr}`);
  redirect(`/events/${eventNr}?dokument=1`);
}
