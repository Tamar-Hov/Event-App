import {
  DOKUMENTART_LABEL,
  type Dokumentart,
} from "@/lib/dokumente";

const STYLES: Record<Dokumentart, string> = {
  Vertrag: "bg-info-soft text-info",
  Angebot: "bg-accent-soft text-accent",
  Bestaetigung: "bg-success-soft text-success",
  Rechnung: "bg-surface-muted text-foreground",
};

export function DokumentartBadge({
  dokumentart,
}: {
  dokumentart: Dokumentart | string;
}) {
  const key = dokumentart as Dokumentart;
  const label = DOKUMENTART_LABEL[key] ?? dokumentart;
  const style = STYLES[key] ?? "bg-surface-muted text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
