import { ZAHLUNGSSTATUS_LABEL, type Zahlungsstatus } from "@/lib/zahlungen";

const STYLES: Record<Zahlungsstatus, string> = {
  offen: "bg-accent-soft text-accent",
  bezahlt: "bg-success-soft text-success",
};

export function ZahlungStatusBadge({
  status,
}: {
  status: Zahlungsstatus | string;
}) {
  const key = status as Zahlungsstatus;
  const label = ZAHLUNGSSTATUS_LABEL[key] ?? status;
  const style = STYLES[key] ?? "bg-surface-muted text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
