import type { Badge } from "../lib/status";
import { Status } from "./Status";
import { toneStyle } from "./tone";

export function Verdict({ badge }: { badge: Badge }) {
  return (
    <span
      style={toneStyle(badge.tone)}
      className="inline-flex items-center whitespace-nowrap rounded-chip bg-[color-mix(in_srgb,var(--tone)_12%,transparent)] px-2 py-0.5 text-[12.5px] font-semibold text-[var(--tone)]"
    >
      {badge.label}
    </span>
  );
}

/** A review's badge: a verdict chip when finished, else a status dot. */
export function ReviewBadge({ value }: { value: { kind: "verdict" | "status"; badge: Badge } }) {
  return value.kind === "verdict" ? <Verdict badge={value.badge} /> : <Status badge={value.badge} />;
}
