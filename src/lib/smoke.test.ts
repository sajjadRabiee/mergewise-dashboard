import { expect, test } from "vitest";

test("tests run in UTC", () => {
  expect(new Date("2026-11-30T10:05:00Z").getHours()).toBe(10);
});
