import { expect, test } from "vitest";
import { hrefFor, parseRoute } from "./route";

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
