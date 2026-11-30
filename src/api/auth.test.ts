import { expect, test } from "vitest";
import { clearAuth, loadAuth, saveAuth } from "./auth";

test("auth round-trips and clears", () => {
  saveAuth(localStorage, { baseUrl: "", token: "abc" });
  expect(loadAuth(localStorage)).toEqual({ baseUrl: "", token: "abc" });
  clearAuth(localStorage);
  expect(loadAuth(localStorage)).toBeNull();
});

test("malformed stored auth loads as null", () => {
  localStorage.setItem("mergewise.auth", "{not json");
  expect(loadAuth(localStorage)).toBeNull();
  localStorage.setItem("mergewise.auth", JSON.stringify({ baseUrl: "", token: "" }));
  expect(loadAuth(localStorage)).toBeNull();
});
