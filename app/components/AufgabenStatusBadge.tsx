import { AUFGABENSTATUS_LABEL, type Aufgabenstatus } from "@/lib/aufgaben";

const STYLES: Record<Aufgabenstatus, string> = {
  offen: "bg-accent-soft text-accent",
  erledigt: "bg-success-soft text-success",
};

export function AufgabenStatusBadge({
  status,
}: {
  status: Aufgabenstatus | string;
}) {
  const key = status as Aufgabenstatus;
  const label = AUFGABENSTATUS_LABEL[key] ?? status;
  const style = STYLES[key] ?? "bg-surface-muted text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
