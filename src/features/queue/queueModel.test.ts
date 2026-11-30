import { describe, expect, test } from "vitest";
import { queueRows } from "./queueModel";
import { build, fixtures } from "../../test/fixtures";

const now = new Date("2026-11-30T10:00:30Z");
const NEXT = "2026-11-30T10:05:00Z";

function queueWithSet() {
  const s = fixtures.state;
  const web = build.cr({
    ref: "gl-1:acme/web:31",
    connection_id: "gl-1",
    host_kind: "gitlab",
    repo: "acme/web",
    number: 31,
    display_ref: "acme/web!31",
    title: "Show the export limit",
    status: "running",
    head_seen_at: s.queue[0]!.head_seen_at,
    set_refs: s.queue[0]!.set_refs,
  });
  // put the set member last so ordering has work to do
  return { s, queue: [s.queue[1]!, s.queue[0]!, web] };
}

describe("queueRows", () => {
  test("settle countdown", () => {
    const { rows } = queueRows(fixtures.state.queue, [], now, "all", NEXT);
    expect(rows.find((r) => r.display === "acme/cli#7")!.settle).toEqual({ text: "8 min left, at 10:08", pct: 20 });
  });

  test("settle overdue", () => {
    const cr = build.cr({ status: "settle", head_seen_at: "2026-11-30T09:40:30Z" });
    expect(queueRows([cr], [], now, "all", NEXT).rows[0]!.settle).toEqual({ text: "At the next check", pct: 100 });
  });

  test("head_seen_at null", () => {
    const cr = build.cr({ status: "settle", head_seen_at: null });
    expect(queueRows([cr], [], now, "all", NEXT).rows[0]!.settle).toEqual({ text: "At the next check", pct: null });
  });

  test("set adjacency and order", () => {
    const { s, queue } = queueWithSet();
    const { rows } = queueRows(queue, s.reviews, now, "all", NEXT);
    expect(rows.map((r) => r.display)).toEqual(["acme/api!12", "acme/web!31", "acme/cli#7"]);
    expect(rows.map((r) => r.set)).toEqual(["start", "end", null]);
    expect(rows[1]!.linkedTo).toEqual(["acme/api!12"]);
    expect(rows[2]!.linkedTo).toEqual([]);
  });

  test("running row opens its review", () => {
    const s = fixtures.state;
    expect(queueRows(s.queue, s.reviews, now, "all", NEXT).rows[0]!.action).toEqual({ kind: "open-review", reviewId: 42 });
  });

  test("failed row retries the failed review", () => {
    const cr = build.cr({ status: "failed" });
    const failed = build.review({ id: 39, status: "failed", members: [{ ...build.review().members[0]!, ref: cr.ref }] });
    const row = queueRows([cr], [failed], now, "all", NEXT).rows[0]!;
    expect(row.action).toEqual({ kind: "retry", reviewId: 39 });
    expect(row.settle.text).toBe("Review 39 failed");
  });

  test("failed row without a known review falls back to review now", () => {
    expect(queueRows([build.cr({ status: "failed" })], [], now, "all", NEXT).rows[0]!.action).toEqual({ kind: "review-now" });
  });

  test("requested is disabled and waits for the next check", () => {
    const row = queueRows([build.cr({ status: "requested" })], [], now, "all", NEXT).rows[0]!;
    expect(row.action).toEqual({ kind: "review-now", disabled: true });
    expect(row.settle.text).toBe("At the next check, 10:05");
  });

  test("counts and filter", () => {
    const { s, queue } = queueWithSet();
    const r = queueRows(queue, s.reviews, now, "reviewing", NEXT);
    expect(r.rows.every((x) => x.badge.label === "Reviewing")).toBe(true);
    expect(r.counts).toEqual({ all: 3, waiting: 1, reviewing: 2, "needs-you": 0 });
  });
});
