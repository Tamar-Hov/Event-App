"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  inputFromFormData,
  istStatusRueckschritt,
  validateEventInput,
  type EventFieldErrors,
  type EventInput,
} from "@/lib/events";
import {
  createEvent,
  getEventStatus,
  updateEvent,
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

  // Status nur vorwärts und nur mit bewusster Bestätigung.
  const aktuellerStatus = await getEventStatus(eventNr);
  if (aktuellerStatus && result.value.status !== aktuellerStatus) {
    if (istStatusRueckschritt(aktuellerStatus, result.value.status)) {
      return {
        errors: {},
        values,
        message: "Der Status kann nicht auf einen früheren Wert gesetzt werden.",
      };
    }
    if (formData.get("statusBestaetigt") === null) {
      return {
        errors: {},
        values,
        message:
          "Bitte bestätigen Sie die Statusänderung. Sie kann nicht rückgängig gemacht werden.",
      };
    }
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
