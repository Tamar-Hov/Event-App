"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { aendereEventdatum } from "@/lib/event-data";

export type DatumFormState = { fehler?: string };

/** Datum als YYYY-MM-DD in lokaler Zeit (toISOString rechnet nach UTC). */
function ymd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

/**
 * F-009: Eventdatum ändern. Direkt speichern; das alte Datum wird als
 * Query-Parameter mitgegeben, damit die Detailseite den Hinweis zeigen kann.
 */
export async function changeEventDateAction(
  eventNr: number,
  _prev: DatumFormState,
  formData: FormData,
): Promise<DatumFormState> {
  const raw = String(formData.get("eventdatum") ?? "").trim();
  const parsed = raw ? new Date(`${raw}T00:00:00`) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) {
    return { fehler: "Bitte ein gültiges Datum angeben." };
  }

  const result = await aendereEventdatum(eventNr, parsed);
  if (!result.ok) return { fehler: result.grund };

  revalidatePath("/");
  revalidatePath(`/events/${eventNr}`);
  redirect(
    `/events/${eventNr}?datumGeaendert=1&vorher=${ymd(result.auswirkung.alt)}`,
  );
}
