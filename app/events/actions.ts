"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  EVENTSTATUS,
  inputFromFormData,
  validateEventInput,
  type EventFieldErrors,
  type EventInput,
  type Eventstatus,
} from "@/lib/events";
import {
  createEvent,
  updateEvent,
  updateEventStatus,
} from "@/lib/event-data";

export type FormState = {
  errors: EventFieldErrors;
  values: EventInput;
  message?: string;
};

export async function createEventAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = inputFromFormData(formData);
  const result = validateEventInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  let eventNr: number;
  try {
    eventNr = await createEvent(result.value);
  } catch {
    return {
      errors: {},
      values,
      message: "Das Event konnte nicht gespeichert werden. Bitte erneut versuchen.",
    };
  }

  revalidatePath("/");
  redirect(`/events/${eventNr}`);
}

export async function updateEventAction(
  eventNr: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = inputFromFormData(formData);
  const result = validateEventInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  try {
    await updateEvent(eventNr, result.value);
  } catch {
    return {
      errors: {},
      values,
      message: "Die Änderungen konnten nicht gespeichert werden.",
    };
  }

  revalidatePath("/");
  revalidatePath(`/events/${eventNr}`);
  redirect(`/events/${eventNr}?gespeichert=1`);
}

export async function updateStatusAction(
  eventNr: number,
  formData: FormData,
): Promise<void> {
  const status = String(formData.get("status") ?? "");
  if (!EVENTSTATUS.includes(status as Eventstatus)) return;
  await updateEventStatus(eventNr, status as Eventstatus);
  revalidatePath("/");
  revalidatePath(`/events/${eventNr}`);
}
