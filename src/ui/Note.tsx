import type { ReactNode } from "react";
import type { Tone } from "../lib/status";
import { toneStyle } from "./tone";

export function Note({ tone = "slate", children, role }: { tone?: Tone; children: ReactNode; role?: "alert" | "status" }) {
  return (
    <div
      role={role}
      style={toneStyle(tone)}
      className="flex gap-2.5 rounded-control bg-[color-mix(in_srgb,var(--tone)_10%,var(--surface))] px-3.5 py-[11px] text-sm shadow-[inset_3px_0_0_var(--tone)]"
    >
      <div>{children}</div>
    </div>
  );
}
