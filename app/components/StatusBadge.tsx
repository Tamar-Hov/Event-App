import { EVENTSTATUS_LABEL, type Eventstatus } from "@/lib/events";

const STYLES: Record<Eventstatus, string> = {
  Anfrage: "bg-info-soft text-info",
  Planung: "bg-accent-soft text-accent",
  Bestaetigt: "bg-success-soft text-success",
  Live: "bg-foreground text-background",
  Abgeschlossen: "bg-surface-muted text-muted",
};

export function StatusBadge({ status }: { status: Eventstatus | string }) {
  const key = status as Eventstatus;
  const label = EVENTSTATUS_LABEL[key] ?? status;
  const style = STYLES[key] ?? "bg-surface-muted text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
