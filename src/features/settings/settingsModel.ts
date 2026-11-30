import type { Health, Settings, SettingsUpdate } from "../../api/types";
import { formatDuration } from "../../lib/time";

type Tick = Settings["tick_s"];
type Settle = Settings["settle_s"];

const opt = <T extends number>(value: T, label: string) => ({ value, label });

// Record keys make a missing or extra contract value a type error.
const TICK: Record<Tick, string> = { 60: "1 min", 120: "2 min", 300: "5 min", 600: "10 min", 900: "15 min", 1800: "30 min" };
const SETTLE: Record<Settle, string> = { 0: "Don't wait", 120: "2 min", 300: "5 min", 600: "10 min", 1200: "20 min" };

export const TICK_OPTIONS = (Object.keys(TICK).map(Number) as Tick[]).sort((a, b) => a - b).map((v) => opt(v, TICK[v]));
export const SETTLE_OPTIONS = (Object.keys(SETTLE).map(Number) as Settle[]).sort((a, b) => a - b).map((v) => opt(v, SETTLE[v]));

export function timingForm(saved: Settings, draft: SettingsUpdate) {
  return {
    dirty: draft.tick_s !== saved.tick_s || draft.settle_s !== saved.settle_s,
    body: { tick_s: draft.tick_s, settle_s: draft.settle_s },
    limit: `${formatDuration(saved.review_timeout_s)}, then the review is marked stalled`,
  };
}

export const uptime = (h: Health) => `mergewise ${h.version}, API ${h.api}, up ${formatDuration(h.uptime_s)}`;
