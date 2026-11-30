import { expect, test } from "vitest";
import { canonicalLocation, hrefFor, parseRoute } from "./route";

test("parseRoute", () => {
  expect(parseRoute("#reviews/41")).toEqual({ view: "reviews", reviewId: 41 });
  expect(parseRoute("#connections/add")).toEqual({ view: "connections", add: true });
  expect(parseRoute("#queue")).toEqual({ view: "queue" });
  expect(parseRoute("")).toEqual({ view: "overview" });
  expect(parseRoute("#nope")).toEqual({ view: "overview" });
  expect(parseRoute("#reviews/abc")).toEqual({ view: "reviews" });
});

test("hrefFor", () => {
  expect(hrefFor({ view: "reviews", reviewId: 41 })).toBe("#reviews/41");
  expect(hrefFor({ view: "connections", add: true })).toBe("#connections/add");
  expect(hrefFor({ view: "overview" })).toBe("#overview");
});

test("a path deep link becomes the app's hash route", () => {
  expect(canonicalLocation("/reviews/41", "")).toBe("/#reviews/41");
  expect(canonicalLocation("/reviews", "")).toBe("/#reviews");
  expect(canonicalLocation("/connections/add", "")).toBe("/#connections/add");
  expect(canonicalLocation("/queue/", "")).toBe("/#queue");
});

test("a hash route wins over the path, and the root needs no change", () => {
  expect(canonicalLocation("/reviews/41", "#queue")).toBe("/#queue");
  expect(canonicalLocation("/", "#queue")).toBeNull();
  expect(canonicalLocation("/", "")).toBeNull();
});

test("an unknown path goes to the root", () => {
  expect(canonicalLocation("/nonsense", "")).toBe("/");
});
