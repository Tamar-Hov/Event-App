import { BUCHUNGSSTATUS_LABEL, type Buchungsstatus } from "@/lib/buchungen";

const STYLES: Record<Buchungsstatus, string> = {
  angefragt: "bg-info-soft text-info",
  zugesagt: "bg-accent-soft text-accent",
  schriftlichBestaetigt: "bg-success-soft text-success",
  geleistet: "bg-success-soft text-success",
  bezahlt: "bg-foreground text-background",
};

export function BuchungStatusBadge({ status }: { status: Buchungsstatus | string }) {
  const key = status as Buchungsstatus;
  const label = BUCHUNGSSTATUS_LABEL[key] ?? status;
  const style = STYLES[key] ?? "bg-surface-muted text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
