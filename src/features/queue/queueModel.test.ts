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
    expect(rows.find((r) => r.display === "acme/cli#7")!.settle).toEqual({ text: "8 min left, at 10:08", pct: 20, note: null });
  });

  test("settle overdue", () => {
    const cr = build.cr({ status: "settle", head_seen_at: "2026-11-30T09:40:30Z" });
    expect(queueRows([cr], [], now, "all", NEXT).rows[0]!.settle).toEqual({ text: "At the next check", pct: 100, note: null });
  });

  test("head_seen_at null", () => {
    const cr = build.cr({ status: "settle", head_seen_at: null });
    expect(queueRows([cr], [], now, "all", NEXT).rows[0]!.settle).toEqual({ text: "At the next check", pct: null, note: null });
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
    expect(queueRows([build.cr({ status: "failed" })], [], now, "all", NEXT).rows[0]!.action).toEqual({
      kind: "review-now",
      label: "Review now",
    });
  });

  test("requested is disabled and waits for the next check", () => {
    const row = queueRows([build.cr({ status: "requested" })], [], now, "all", NEXT).rows[0]!;
    expect(row.action).toEqual({ kind: "review-now", label: "Review now", disabled: true });
    expect(row.settle.text).toBe("At the next check, 10:05");
  });

  test("counts and filter", () => {
    const { s, queue } = queueWithSet();
    const r = queueRows(queue, s.reviews, now, "reviewing", NEXT);
    expect(r.rows.every((x) => x.badge.label === "Reviewing")).toBe(true);
    expect(r.counts).toEqual({ all: 3, waiting: 1, reviewing: 2, "needs-you": 0 });
  });
});

describe("review changes", () => {
  const one = (over: Parameters<typeof build.cr>[0]) => queueRows([build.cr(over)], [], now, "all", NEXT).rows[0]!;

  test("a reviewed change request with new pushes offers Review changes, with Full review as the extra", () => {
    const r = one({ status: "reviewed", last_reviewed_head: "88aa0f31", changed_since_review: true });
    expect(r.newChanges).toBe(true);
    expect(r.action).toEqual({ kind: "review-changes" });
    expect(r.more).toEqual({ kind: "review-full", label: "Full review" });
    expect(r.settle.text).toBe("Last reviewed at 88aa0f31");
  });

  test("reviewed before and unchanged: the button is Full review", () => {
    const r = one({ status: "reviewed", last_reviewed_head: "88aa0f31", changed_since_review: false });
    expect(r.newChanges).toBe(false);
    expect(r.action).toEqual({ kind: "review-now", label: "Full review" });
    expect(r.more).toBeNull();
    expect(r.settle.text).toBe("Reviewed at this head");
  });

  test("never reviewed: Review now", () => {
    expect(one({ status: "settle", last_reviewed_head: null, changed_since_review: false }).action).toEqual({
      kind: "review-now",
      label: "Review now",
    });
    expect(one({ status: "baseline", last_reviewed_head: null, changed_since_review: false }).action).toEqual({
      kind: "review-now",
      label: "Review now",
    });
  });

  test("a standing request stays disabled, still marked as changed", () => {
    const r = one({ status: "requested", last_reviewed_head: "88aa0f31", changed_since_review: true });
    expect(r.action).toEqual({ kind: "review-now", label: "Full review", disabled: true });
    expect(r.more).toBeNull();
    expect(r.newChanges).toBe(true);
  });

  test("a running review is not marked as changed", () => {
    const s = fixtures.state;
    const r = queueRows(s.queue, s.reviews, now, "all", NEXT).rows.find((x) => x.display === "acme/api!12")!;
    expect(r.newChanges).toBe(false);
    expect(r.action.kind).toBe("open-review");
  });
});

describe("rows with new changes never claim to be reviewed", () => {
  const one = (over: Parameters<typeof build.cr>[0]) => queueRows([build.cr(over)], [], now, "all", NEXT).rows[0]!;
  const changed = { last_reviewed_head: "1f00aa11", changed_since_review: true } as const;

  test("status reviewed with new changes reads New changes, not Reviewed", () => {
    const r = one({ status: "reviewed", ...changed });
    expect(r.badge).toEqual({ label: "New changes", tone: "blue" });
    expect(r.settle).toEqual({ text: "Last reviewed at 1f00aa11", pct: null, note: null });
  });

  test("a settling row keeps its real status and countdown, with the last reviewed head as a note", () => {
    const r = one({ status: "settle", ...changed });
    expect(r.badge).toEqual({ label: "Settling", tone: "slate", hollow: true });
    expect(r.settle).toEqual({ text: "8 min left, at 10:08", pct: 20, note: "Last reviewed at 1f00aa11" });
  });

  test("a due row keeps its status, with the note", () => {
    const r = one({ status: "due", ...changed });
    expect(r.badge.label).toBe("Due next check");
    expect(r.settle).toEqual({ text: "At the next check, 10:05", pct: null, note: "Last reviewed at 1f00aa11" });
  });

  test("no changes: no note, and reviewed stays Reviewed", () => {
    const r = one({ status: "reviewed", last_reviewed_head: "1f00aa11", changed_since_review: false });
    expect(r.badge.label).toBe("Reviewed");
    expect(r.settle).toEqual({ text: "Reviewed at this head", pct: null, note: null });
  });

  test("no row with new changes says Reviewed at this head or shows Reviewed", () => {
    for (const status of ["requested", "due", "settle", "reviewed", "baseline", "failed", "unknown"] as const) {
      const r = one({ status, ...changed });
      expect(r.badge.label).not.toBe("Reviewed");
      expect(`${r.settle.text} ${r.settle.note ?? ""}`).not.toContain("Reviewed at this head");
      expect(`${r.settle.text} ${r.settle.note ?? ""}`).toContain("Last reviewed at 1f00aa11");
    }
  });
});
