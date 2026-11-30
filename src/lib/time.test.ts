import { expect, test } from "vitest";
import { formatClock, formatDuration, formatDurationExact, formatWhen, secondsUntil } from "./time";

const now = new Date("2026-11-30T10:00:30Z");

test("formatClock", () => {
  expect(formatClock("2026-11-30T09:05:00Z")).toBe("09:05");
});

test("formatDuration", () => {
  expect(formatDuration(45)).toBe("45 s");
  expect(formatDuration(510)).toBe("8 min");
  expect(formatDuration(5100)).toBe("1 h 25 min");
  expect(formatDuration(7200)).toBe("2 h");
  expect(formatDuration(-5)).toBe("0 s");
});

test("formatDurationExact", () => {
  expect(formatDurationExact(700)).toBe("11 min 40 s");
  expect(formatDurationExact(600)).toBe("10 min");
});

test("formatWhen", () => {
  expect(formatWhen("2026-11-30T08:21:40Z", now)).toBe("08:21");
  expect(formatWhen("2026-11-29T16:12:00Z", now)).toBe("Yesterday 16:12");
  expect(formatWhen("2026-11-28T09:00:00Z", now)).toBe("28 Nov");
});

test("secondsUntil", () => {
  expect(secondsUntil(null, now)).toBeNull();
  expect(secondsUntil("2026-11-30T10:05:00Z", now)).toBe(270);
  expect(secondsUntil("2026-11-30T10:00:00Z", now)).toBe(-30);
});
