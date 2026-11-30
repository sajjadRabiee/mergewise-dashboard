import { describe, expect, test } from "vitest";
import {
  CR_STATUSES,
  OUTCOMES,
  REVIEW_STATUSES,
  SEVERITIES,
  VERDICTS,
  crStatus,
  outcome,
  reviewBadge,
  reviewStatus,
  severity,
  verdictBadge,
} from "./status";
import { build } from "../test/fixtures";

describe("status vocabulary", () => {
  test("every contract enum has a badge", () => {
    const all = [
      ...CR_STATUSES.map(crStatus),
      ...REVIEW_STATUSES.map(reviewStatus),
      ...VERDICTS.map((v) => verdictBadge(v)!),
      ...SEVERITIES.map(severity),
      ...OUTCOMES.map(outcome),
    ];
    for (const b of all) {
      expect(b.label.length).toBeGreaterThan(0);
      expect(b.label).not.toBe(b.label.toUpperCase());
    }
  });

  test("change request statuses", () => {
    expect(crStatus("settle")).toEqual({ label: "Settling", tone: "slate", hollow: true });
    expect(crStatus("requested")).toEqual({ label: "Review now asked", tone: "blue" });
    expect(crStatus("running")).toEqual({ label: "Reviewing", tone: "mark" });
    expect(crStatus("baseline")).toEqual({ label: "Seen before connecting", tone: "grey", hollow: true });
    expect(crStatus("failed")).toEqual({ label: "Failed", tone: "red" });
  });

  test("review statuses", () => {
    expect(reviewStatus("stalled")).toEqual({ label: "Stalled", tone: "purple" });
    expect(reviewStatus("skipped-head-moved")).toEqual({ label: "Skipped, new push", tone: "grey", hollow: true });
    expect(reviewStatus("undone")).toEqual({ label: "Undone", tone: "grey", hollow: true });
  });

  test("verdicts, severities and outcomes", () => {
    expect(verdictBadge("none")).toEqual({ label: "No issues", tone: "green" });
    expect(verdictBadge("needs_changes")).toEqual({ label: "Needs changes", tone: "orange" });
    expect(verdictBadge(null)).toBeNull();
    expect(severity("major")).toEqual({ label: "Major", tone: "orange" });
    expect(outcome("accepted")).toEqual({ label: "Accepted", tone: "green" });
  });

  test("reviewBadge", () => {
    expect(reviewBadge(build.review({ status: "done", verdict: "none" }))).toEqual({
      kind: "verdict",
      badge: { label: "No issues", tone: "green" },
    });
    expect(reviewBadge(build.review({ status: "failed", verdict: null }))).toEqual({
      kind: "status",
      badge: { label: "Failed", tone: "red" },
    });
  });
});

test("a severity or outcome this dashboard doesn't know reads neutrally instead of crashing", () => {
  expect(severity("critical" as never)).toEqual({ label: "critical", tone: "grey" });
  expect(outcome("superseded" as never)).toEqual({ label: "superseded", tone: "grey" });
});
