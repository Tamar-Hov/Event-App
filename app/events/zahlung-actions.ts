"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  ZAHLUNGSSTATUS,
  inputFromFormData,
  istZahlungsstatusRueckschritt,
  validateZahlungInput,
  type ZahlungFieldErrors,
  type ZahlungInput,
  type Zahlungsstatus,
} from "@/lib/zahlungen";
import {
  createZahlung,
  getZahlungStatus,
  updateZahlungStatus,
} from "@/lib/event-data";

export type ZahlungFormState = {
  errors: ZahlungFieldErrors;
  values: ZahlungInput;
  message?: string;
};

export type ZahlungStatusState = {
  fehler?: string;
};

export async function createZahlungAction(
  eventNr: number,
  _prev: ZahlungFormState,
  formData: FormData,
): Promise<ZahlungFormState> {
  const values = inputFromFormData(formData);
  const result = validateZahlungInput(values);

  if (!result.ok) {
    return { errors: result.errors, values };
  }

  try {
    await createZahlung(eventNr, result.value);
  } catch {
    return {
      errors: {},
      values,
      message:
        "Die Zahlung konnte nicht gespeichert werden. Bitte erneut versuchen.",
    };
  }

  revalidatePath("/");
  revalidatePath(`/events/${eventNr}`);
  redirect(`/events/${eventNr}?zahlung=1`);
}

export async function updateZahlungStatusAction(
  eventNr: number,
  zahlungNr: number,
  _prev: ZahlungStatusState,
  formData: FormData,
): Promise<ZahlungStatusState> {
  const status = String(formData.get("status") ?? "");
  if (!ZAHLUNGSSTATUS.includes(status as Zahlungsstatus)) return {};

  const aktuellerStatus = await getZahlungStatus(zahlungNr);
  if (!aktuellerStatus) return {};

  // Status nur vorwärts.
  if (istZahlungsstatusRueckschritt(aktuellerStatus, status as Zahlungsstatus)) {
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

  await updateZahlungStatus(zahlungNr, status as Zahlungsstatus);
  revalidatePath("/");
  revalidatePath(`/events/${eventNr}`);
  return {};
}
