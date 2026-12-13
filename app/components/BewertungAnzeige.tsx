import { Star } from "lucide-react";
import { BEWERTUNG_MAX } from "@/lib/dienstleister";

/** Sterne-Anzeige einer Bewertung (1–5). Ohne Bewertung ein leiser Strich. */
export function BewertungAnzeige({
  bewertung,
}: {
  bewertung: number | null;
}) {
  if (bewertung === null) {
    return <span className="text-sm text-muted">–</span>;
  }

  return (
    <span
      className="inline-flex items-center gap-0.5"
      title={`${bewertung} von ${BEWERTUNG_MAX}`}
      aria-label={`${bewertung} von ${BEWERTUNG_MAX} Sternen`}
    >
      {Array.from({ length: BEWERTUNG_MAX }, (_, i) => (
        <Star
          key={i}
          aria-hidden
          className={`h-3.5 w-3.5 ${
            i < bewertung
              ? "fill-accent text-accent"
              : "fill-none text-border"
          }`}
        />
      ))}
    </span>
  );
}
