import type { Badge } from "../lib/status";
import { toneStyle } from "./tone";

/** A coloured dot and a label. The "mark" tone (running now) gets the highlighter dot. */
export function Status({ badge, className = "" }: { badge: Badge; className?: string }) {
  const mark = badge.tone === "mark";
  return (
    <span
      style={toneStyle(badge.tone)}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-semibold ${mark ? "text-ink" : "text-[var(--tone)]"} ${className}`}
    >
      <span
        aria-hidden
        className={`size-2 flex-none rounded-full ${
          mark
            ? "bg-mark shadow-[0_0_0_2px_color-mix(in_srgb,var(--mark)_35%,transparent)] motion-safe:animate-[mark-pulse_1.6s_ease-in-out_infinite]"
            : badge.hollow
              ? "shadow-[inset_0_0_0_1.6px_var(--tone)]"
              : "bg-[var(--tone)]"
        }`}
      />
      {badge.label}
    </span>
  );
}
