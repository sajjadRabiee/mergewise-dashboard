import { useEffect, useRef } from "react";
import type { View } from "./route";

const VIEW_KEYS: Record<string, View> = { o: "overview", q: "queue", r: "reviews", c: "connections", l: "lessons", s: "settings" };
export const SHORTCUTS: { keys: string; does: string }[] = [
  ...Object.entries(VIEW_KEYS).map(([k, v]) => ({ keys: `g ${k}`, does: `Go to ${v[0]!.toUpperCase()}${v.slice(1)}` })),
  { keys: "?", does: "Show these shortcuts" },
];

export type ShortcutState = { pendingG: boolean };

export function shortcutReducer(state: ShortcutState, key: string): { state: ShortcutState; go?: View; help?: boolean } {
  if (state.pendingG) {
    const go = VIEW_KEYS[key];
    return go ? { state: { pendingG: false }, go } : { state: { pendingG: false } };
  }
  if (key === "g") return { state: { pendingG: true } };
  if (key === "?") return { state: { pendingG: false }, help: true };
  return { state: { pendingG: false } };
}

export function useShortcuts(onGo: (v: View) => void, onHelp: () => void): void {
  const state = useRef<ShortcutState>({ pendingG: false });
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea, select, [contenteditable=true]")) return;
      const r = shortcutReducer(state.current, e.key);
      state.current = r.state;
      if (r.go) onGo(r.go);
      if (r.help) onHelp();
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [onGo, onHelp]);
}
