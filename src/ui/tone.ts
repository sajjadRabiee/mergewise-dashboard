import type { CSSProperties } from "react";
import type { Tone } from "../lib/status";

export const toneVar = (t: Tone) => (t === "mark" ? "var(--mark)" : `var(--st-${t})`);
export const toneStyle = (t: Tone) => ({ "--tone": toneVar(t) }) as CSSProperties;
