import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, expect, test } from "vitest";

// The inline script in index.html applies the saved theme before the bundle loads (no flash of the wrong theme).
const html = readFileSync(resolve(__dirname, "../../index.html"), "utf8");
const script = html.match(/<script id="theme-init">([\s\S]*?)<\/script>/)?.[1];
const headBeforeModule = html.indexOf('id="theme-init"') < html.indexOf('type="module"');

const run = () => new Function(script!)();

afterEach(() => document.documentElement.removeAttribute("data-theme"));

test("index.html has the theme script before the app bundle", () => {
  expect(script).toBeTruthy();
  expect(headBeforeModule).toBe(true);
});

test("a saved theme is applied", () => {
  localStorage.setItem("mergewise.theme", "dark");
  run();
  expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  localStorage.setItem("mergewise.theme", "light");
  run();
  expect(document.documentElement.getAttribute("data-theme")).toBe("light");
});

test("system or junk values leave the attribute unset", () => {
  localStorage.setItem("mergewise.theme", "neon");
  run();
  expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
});

test("unavailable storage does not throw", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage")!;
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new Error("blocked");
    },
  });
  try {
    expect(run).not.toThrow();
  } finally {
    Object.defineProperty(globalThis, "localStorage", original);
  }
});
