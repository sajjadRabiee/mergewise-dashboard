import { describe, expect, test } from "vitest";
import { connectionMini, latestReviews, nowPanel, rail, runLine, todayCounts } from "./overviewModel";
import { build, fixtures } from "../../test/fixtures";

const now = new Date("2026-11-30T10:00:30Z");

describe("nowPanel", () => {
  test("running", () => {
    const p = nowPanel(fixtures.state, now);
    expect(p).toMatchObject({
      kind: "running",
      title: "Add rate limits to the export endpoint",
      extra: 1,
      refs: ["acme/api!12", "acme/web!31"],
      reviewId: 42,
      started: "09:52",
      session: "in Herdr terminal t7",
      elapsed: "8 min",
      limit: "30 min",
    });
    expect(p.kind === "running" && p.pct).toBeCloseTo(28.33, 1);
  });

  test("paused", () => {
    const s = fixtures.state;
    s.service.paused = true;
    expect(nowPanel(s, now)).toEqual({ kind: "paused", reason: null });
  });

  test("idle", () => {
    const s = fixtures.state;
    s.service.running_review_id = null;
    s.reviews = s.reviews.filter((r) => r.status !== "running");
    expect(nowPanel(s, now)).toEqual({ kind: "idle", next: "10:05" });
  });

  test("pct never exceeds 100", () => {
    const p = nowPanel(fixtures.state, new Date("2026-11-30T11:00:00Z"));
    expect(p.kind === "running" && p.pct).toBe(100);
  });
});

describe("rail", () => {
  test("checks", () => {
    const r = rail(fixtures.state, now);
    expect(r.checks.map((c) => c.at)).toEqual(["10:05", "10:10", "10:15", "10:20"]);
    expect(r.checks[0]).toMatchObject({ next: true, pct: 22.5 });
    expect(r.checks[1]!.next).toBe(false);
  });

  test("settle item", () => {
    const item = rail(fixtures.state, now).items.find((i) => i.display === "acme/cli#7");
    expect(item).toMatchObject({ label: "settles 10:08", pct: 40, pickupPct: 47.5, tone: "slate" });
  });

  test("requested item sits on the next check", () => {
    const s = fixtures.state;
    s.queue.push(build.cr({ ref: "gl-1:acme/api:15", display_ref: "acme/api!15", status: "requested" }));
    expect(rail(s, now).items.find((i) => i.display === "acme/api!15")).toMatchObject({
      label: "review now",
      pct: 22.5,
      pickupPct: 22.5,
      tone: "blue",
    });
  });

  test("head_seen_at null is omitted", () => {
    const s = fixtures.state;
    s.queue[1]!.head_seen_at = null;
    expect(rail(s, now).items).toEqual([]);
  });

  test("paused has no checks or pickups", () => {
    const s = fixtures.state;
    s.service.paused = true;
    const r = rail(s, now);
    expect(r.checks).toEqual([]);
    expect(r.items[0]!.pickupPct).toBeNull();
  });

  test("beyond window counts as later", () => {
    const s = fixtures.state;
    s.queue[1]!.head_seen_at = "2026-11-30T10:20:30Z";
    const r = rail(s, now);
    expect(r.items).toEqual([]);
    expect(r.later).toBe(1);
  });

  test("already settled clamps to now", () => {
    const s = fixtures.state;
    s.queue[1]!.head_seen_at = "2026-11-30T09:40:00Z";
    expect(rail(s, now).items[0]).toMatchObject({ pct: 0, pickupPct: 22.5 });
  });
});

test("todayCounts", () => {
  const s = fixtures.state;
  s.service.today = { reviewed: 11, comments: 24, failed: 1 };
  expect(todayCounts(s)).toEqual({ queue: 2, queueLabel: "in the queue", reviewed: 11, comments: 24, failed: 1 });
});

test("the queue count mentions new changes", () => {
  const s = fixtures.state;
  s.queue[1] = { ...s.queue[1]!, status: "reviewed", last_reviewed_head: "11aa22bb", changed_since_review: true };
  expect(todayCounts(s).queueLabel).toBe("in the queue, 1 with new changes");
});

test("latestReviews", () => {
  const rows = latestReviews(fixtures.state, now);
  expect(rows[1]).toEqual({
    id: 41,
    title: "Retry failed uploads",
    sub: "acme/cli#5",
    comments: "2 comments",
    badge: { kind: "verdict", badge: { label: "Needs changes", tone: "orange" } },
    when: "08:21",
  });
  expect(rows[0]!.comments).toBe("");
});

test("runLine", () => {
  const [a, b] = fixtures.state.runs;
  expect(runLine(a!)).toEqual({ id: 310, at: "10:00", text: "Check: 4 seen, 0 due", took: "4 s", failed: false });
  expect(runLine(b!).text).toBe("Learn: 12 checked, 1 replies, 0 lessons");
  expect(runLine({ ...a!, result: null, error: "host-error 502" })).toMatchObject({ text: "Check failed: host-error 502", failed: true });
});

test("connectionMini", () => {
  const [gl, gh] = fixtures.state.connections;
  expect(connectionMini(gl!, now)).toMatchObject({ id: "gl-1", label: "Work GitLab", hostKind: "gitlab", sub: "Selected repos, checked 10:00", ok: true });
  expect(connectionMini(gh!, now).sub).toBe("All repos, review only, checked 10:00");
  expect(connectionMini({ ...gl!, last_error: "token-expired" }, now)).toMatchObject({
    sub: "The token expired. GitLab answered 401.",
    ok: false,
  });
});

test("a zero check interval cannot loop forever", () => {
  const s = fixtures.state;
  (s.service.settings as { tick_s: number }).tick_s = 0;
  expect(rail(s, now).checks.map((c) => c.at)).toEqual(["10:05"]);
});

test("connectionMini shows a paused connection", () => {
  const [gl] = fixtures.state.connections;
  expect(connectionMini({ ...gl!, paused_reason: "write-token" }, now)).toMatchObject({
    sub: "Posting paused: posting with the write token failed",
    ok: false,
    status: { label: "Paused", tone: "orange" },
  });
  expect(connectionMini(gl!, now).status).toEqual({ label: "OK", tone: "green" });
});
