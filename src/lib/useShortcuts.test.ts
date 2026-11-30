import { expect, test } from "vitest";
import { shortcutReducer } from "./useShortcuts";

test("g then a view letter navigates", () => {
  const a = shortcutReducer({ pendingG: false }, "g");
  expect(a).toEqual({ state: { pendingG: true } });
  expect(shortcutReducer(a.state, "q")).toEqual({ state: { pendingG: false }, go: "queue" });
});

test("g then an unknown key does nothing", () => {
  expect(shortcutReducer({ pendingG: true }, "x")).toEqual({ state: { pendingG: false } });
});

test("a view letter without g does nothing", () => {
  expect(shortcutReducer({ pendingG: false }, "q")).toEqual({ state: { pendingG: false } });
});

test("? opens help", () => {
  expect(shortcutReducer({ pendingG: false }, "?")).toEqual({ state: { pendingG: false }, help: true });
});
