import { expect, test } from "vitest";
import { applyTheme, loadTheme, saveTheme } from "./theme";

test("theme choice persists", () => {
  expect(loadTheme(localStorage)).toBe("system");
  saveTheme(localStorage, "dark");
  expect(loadTheme(localStorage)).toBe("dark");
  localStorage.setItem("mergewise.theme", "neon");
  expect(loadTheme(localStorage)).toBe("system");
});

test("applyTheme sets or removes data-theme", () => {
  const el = document.createElement("html");
  applyTheme(el, "light");
  expect(el.getAttribute("data-theme")).toBe("light");
  applyTheme(el, "system");
  expect(el.hasAttribute("data-theme")).toBe(false);
});
