import { expect, test } from "vitest";
import { SETTLE_OPTIONS, TICK_OPTIONS, timingForm, uptime } from "./settingsModel";
import { fixtures } from "../../test/fixtures";

test("options cover the contract enums", () => {
  expect(TICK_OPTIONS.map((o) => o.value)).toEqual([60, 120, 300, 600, 900, 1800]);
  expect(TICK_OPTIONS.map((o) => o.label)).toEqual(["1 min", "2 min", "5 min", "10 min", "15 min", "30 min"]);
  expect(SETTLE_OPTIONS.map((o) => o.value)).toEqual([0, 120, 300, 600, 1200]);
  expect(SETTLE_OPTIONS[0]!.label).toBe("Don't wait");
});

test("timingForm", () => {
  const saved = fixtures.settings;
  expect(timingForm(saved, { tick_s: 300, settle_s: 600 })).toEqual({
    dirty: false,
    body: { tick_s: 300, settle_s: 600 },
    limit: "30 min, then the review is marked stalled",
  });
  expect(timingForm(saved, { tick_s: 120, settle_s: 600 })).toMatchObject({ dirty: true, body: { tick_s: 120, settle_s: 600 } });
});

test("uptime", () => {
  expect(uptime({ version: "0.1.0", api: "v1", uptime_s: 5123 })).toBe("mergewise 0.1.0, API v1, up 1 h 25 min");
});
