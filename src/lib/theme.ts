import { useEffect, useState } from "react";

export type ThemeChoice = "system" | "light" | "dark";
const KEY = "mergewise.theme";

export function loadTheme(storage: Storage): ThemeChoice {
  try {
    const v = storage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function saveTheme(storage: Storage, c: ThemeChoice): void {
  try {
    if (c === "system") storage.removeItem(KEY);
    else storage.setItem(KEY, c);
  } catch {
    // per-browser convenience only
  }
}

export function applyTheme(root: HTMLElement, c: ThemeChoice): void {
  if (c === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", c);
}

export function useTheme(): [ThemeChoice, (c: ThemeChoice) => void] {
  const [theme, setTheme] = useState(() => loadTheme(localStorage));
  useEffect(() => {
    applyTheme(document.documentElement, theme);
    saveTheme(localStorage, theme);
  }, [theme]);
  return [theme, setTheme];
}
