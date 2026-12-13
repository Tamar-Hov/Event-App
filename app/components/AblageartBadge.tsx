import { ABLAGEART_LABEL, type Ablageart } from "@/lib/dokumente";

const STYLES: Record<Ablageart, string> = {
  digital: "bg-surface-muted text-muted",
  physisch: "bg-accent-soft text-accent",
};

export function AblageartBadge({
  ablageart,
}: {
  ablageart: Ablageart | string;
}) {
  const key = ablageart as Ablageart;
  const label = ABLAGEART_LABEL[key] ?? ablageart;
  const style = STYLES[key] ?? "bg-surface-muted text-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${style}`}
    >
      {label}
    </span>
  );
}
