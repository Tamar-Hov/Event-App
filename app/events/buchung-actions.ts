"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  BUCHUNGSSTATUS,
  inputFromFormData,
  istBuchungsstatusRueckschritt,
  validateBuchungInput,
  type BuchungFieldErrors,
  type BuchungInput,
  type Buchungsstatus,
} from "@/lib/buchungen";
import {
  pruefeBudgetNeubuchung,
  pruefeNeueZusatzleistung,
} from "@/lib/budget";
import {
  createBuchung,
  getBuchungStatus,
  getEventBudget,
  istAnzahlungBezahlt,
  setBuchungKundenFreigabe,
  setBudgetFreigabe,
  updateBuchungStatus,
} from "@/lib/event-data";
import { pruefeAnzahlungspflicht } from "@/lib/zahlungen";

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

  const budget = await getEventBudget(eventNr);
  if (budget) {
    const sperre = pruefeBudgetNeubuchung(budget);
    if (!sperre.erlaubt) {
      return { errors: {}, values, message: sperre.grund };
    }

    if (result.value.istZusatzleistung) {
      const bisherigeSumme = budget.zusatzSumme;
      const zusatz = pruefeNeueZusatzleistung({
        bisherigeSumme,
        preis: result.value.preis,
        kundenFreigabe: result.value.kundenFreigabe,
      });
      if (zusatz.fehler) {
        return {
          errors: { kundenFreigabe: zusatz.fehler },
          values,
        };
      }
    }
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

export type BuchungStatusState = {
  warnung?: string;
  zielStatus?: string;
  fehler?: string;
};

/**
 * BR1: Ab "zugesagt" braucht eine Buchung die bezahlte Anzahlung. Fehlt sie,
 * wird der Wechsel nicht hart blockiert, sondern als Warnung zurückgegeben
 * und erst nach bewusster Bestätigung (bestaetigt=1) gesetzt. "angefragt"
 * ist ohne Anzahlung erlaubt.
 */
export async function updateBuchungStatusAction(
  eventNr: number,
  buchungNr: number,
  _prev: BuchungStatusState,
  formData: FormData,
): Promise<BuchungStatusState> {
  const status = String(formData.get("status") ?? "");
  if (!BUCHUNGSSTATUS.includes(status as Buchungsstatus)) return {};

  const aktuellerStatus = await getBuchungStatus(buchungNr);
  if (!aktuellerStatus) return {};

  // Status nur vorwärts.
  if (istBuchungsstatusRueckschritt(aktuellerStatus, status as Buchungsstatus)) {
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

  const bestaetigt = String(formData.get("bestaetigt") ?? "") === "1";
  if (status !== "angefragt" && !bestaetigt) {
    const anzahlungBezahlt = await istAnzahlungBezahlt(eventNr);
    const pruefung = pruefeAnzahlungspflicht({
      buchungsstatus: status,
      anzahlungBezahlt,
    });
    if (pruefung.warnung) {
      return { warnung: pruefung.grund, zielStatus: status };
    }
  }

  await updateBuchungStatus(buchungNr, status as Buchungsstatus);
  revalidatePath(`/events/${eventNr}`);
  return {};
}

/** BR3: Inhaberin gibt das zu 100 % verplante Budget wieder frei. */
export async function setBudgetFreigabeAction(
  eventNr: number,
  formData: FormData,
): Promise<void> {
  const freigabe = String(formData.get("freigabe") ?? "") === "1";
  await setBudgetFreigabe(eventNr, freigabe);
  revalidatePath("/");
  revalidatePath(`/events/${eventNr}`);
}

/** Haekchen „Kunde hat der Zusatzleistung zugestimmt“. */
export async function setKundenFreigabeAction(
  eventNr: number,
  buchungNr: number,
  formData: FormData,
): Promise<void> {
  const freigabe = String(formData.get("kundenFreigabe") ?? "") === "1";
  await setBuchungKundenFreigabe(buchungNr, freigabe);
  revalidatePath(`/events/${eventNr}`);
}
