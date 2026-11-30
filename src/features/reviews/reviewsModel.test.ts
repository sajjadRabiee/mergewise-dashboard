import { describe, expect, test } from "vitest";
import { detailModel, listItem, nextBefore } from "./reviewsModel";
import { build, fixtures } from "../../test/fixtures";

const now = new Date("2026-11-30T10:00:30Z");
const T = 1800;

describe("listItem", () => {
  test("running", () => {
    const item = listItem(fixtures.state.reviews[0]!, now, T);
    expect(item).toMatchObject({ id: 42, lead: "acme/api!12", more: 1, title: "Add rate limits to the export endpoint" });
    expect(item.when).toBe("Started 09:52, 8 min so far, in Herdr");
    expect(item.badge).toEqual({ kind: "status", badge: { label: "Reviewing", tone: "mark" } });
  });

  test("done", () => {
    expect(listItem(fixtures.reviews[0]!, now, T).when).toBe("08:21, 2 comments");
    expect(listItem(build.review({ comment_count: 0 }), now, T).when).toBe("08:21, no comments");
  });

  test("failed and stalled", () => {
    expect(listItem(build.review({ status: "failed", verdict: null, error: "the reviewer wrote no result" }), now, T).when).toBe(
      "08:21, the reviewer wrote no result",
    );
    expect(
      listItem(build.review({ status: "stalled", verdict: null, started_at: "2026-11-29T11:03:00Z", finished_at: null }), now, T).when,
    ).toBe("Yesterday 11:03, ran past 30 min");
  });
});

describe("detailModel", () => {
  test("facts", () => {
    const d = detailModel(fixtures.reviewDetail, now, T);
    expect(d.title).toBe("Retry failed uploads");
    expect(d.kind).toBe("Review 41, automatic");
    expect(d.facts).toEqual(["Started 08:10, finished 08:21 (11 min 40 s)", "2 comments posted"]);
  });

  test("session fact", () => {
    const d = fixtures.reviewDetail;
    d.session = { kind: "headless", terminal: null };
    expect(detailModel(d, now, T).facts).toContain("Ran headless");
    d.session = { kind: "herdr", terminal: "t7" };
    expect(detailModel(d, now, T).facts).toContain("In Herdr terminal t7");
  });

  test("actions", () => {
    const d = fixtures.reviewDetail;
    expect(detailModel(d, now, T).actions).toEqual({ retry: false, undo: true });
    expect(detailModel({ ...d, status: "stalled" }, now, T).actions).toEqual({ retry: true, undo: false });
    expect(detailModel({ ...d, comment_count: 0 }, now, T).actions.undo).toBe(false);
  });

  test("approve label", () => {
    const d = fixtures.reviewDetail;
    expect(detailModel(d, now, T).members[0]!.approve).toEqual({
      label: "Approve on GitHub",
      disabled: true,
      why: "This connection has no write token",
    });
    d.members[0]!.can_write = true;
    d.members[0]!.host_kind = "gitlab";
    expect(detailModel(d, now, T).members[0]!.approve).toEqual({ label: "Approve on GitLab", disabled: false, why: null });
  });

  test("comments", () => {
    const [a, b] = detailModel(fixtures.reviewDetail, now, T).comments;
    expect(a).toMatchObject({
      where: "src/upload.py:88",
      meta: ["correctness", "high confidence"],
      sev: { label: "Major", tone: "orange" },
      outcome: { label: "Accepted", tone: "green", at: "09:02" },
      rule: "retry-without-backoff",
      hostName: "GitHub",
    });
    expect(b!.meta).toEqual(["legibility", "medium confidence", "Question"]);
    const d = fixtures.reviewDetail;
    d.comments[0]!.path = null;
    expect(detailModel(d, now, T).comments[0]!.where).toBe("General comment");
  });

  test("problem", () => {
    const d = fixtures.reviewDetail;
    expect(detailModel(d, now, T).problem).toBeNull();
    expect(detailModel({ ...d, nothing_landed: true }, now, T).problem).toBe("Every post failed: nothing reached the host.");
    expect(detailModel({ ...d, status: "failed", error: "reviewer exited 1" }, now, T).problem).toBe("reviewer exited 1");
  });
});

test("nextBefore", () => {
  const full = Array.from({ length: 50 }, (_, i) => build.review({ id: 56 - i }));
  expect(nextBefore([full])).toBe(7);
  expect(nextBefore([full, [build.review({ id: 3 })]])).toBeNull();
  expect(nextBefore([])).toBeNull();
});
