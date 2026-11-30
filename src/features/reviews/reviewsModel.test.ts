import { describe, expect, test } from "vitest";
import { approveErrorView, detailModel, latestReviewIds, listItem, nextBefore, undoErrorText, undoResultText } from "./reviewsModel";
import { ApiError } from "../../api/client";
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
    d.members[0]!.can_write = true;
    expect(detailModel(d, now, T).actions).toEqual({ retry: false, undo: { disabled: false, why: null } });
    expect(detailModel({ ...d, status: "stalled" }, now, T).actions).toEqual({ retry: true, undo: null });
    expect(detailModel({ ...d, status: "undone" }, now, T).actions.undo).toBeNull();
    expect(detailModel({ ...d, status: "failed" }, now, T).actions.undo).toBeNull();
  });

  test("undo is disabled when no member can write", () => {
    const d = fixtures.reviewDetail;
    expect(detailModel(d, now, T).actions.undo).toEqual({
      disabled: true,
      why: "No write token on this review's connection, so its comments can't be deleted.",
    });
  });

  test("undo confirmation", () => {
    const d = fixtures.reviewDetail;
    expect(detailModel(d, now, T).undoConfirm).toBe(
      "Undo review 41? This deletes its 2 comments on GitHub, except comments that have replies, which are kept. " +
        "acme/cli#5 won't be reviewed again until a new push or Review now.",
    );
  });

  test("approve label", () => {
    const d = fixtures.reviewDetail;
    expect(detailModel(d, now, T).members[0]!.approve).toMatchObject({
      label: "Approve on GitHub",
      disabled: true,
      why: "This connection has no write token",
    });
    d.members[0]!.can_write = true;
    d.members[0]!.host_kind = "gitlab";
    expect(detailModel(d, now, T).members[0]!.approve).toMatchObject({ label: "Approve on GitLab", disabled: false, why: null });
  });

  test("approve asks for confirmation first", () => {
    const d = fixtures.reviewDetail;
    d.members[0]!.can_write = true;
    expect(detailModel(d, now, T).members[0]!.approve.confirm).toBe(
      "Approve acme/cli#5 on GitHub? mergewise approves it with this connection's write token, so the approval " +
        "shows on GitHub under that account. You can't take it back from here.",
    );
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

describe("review changes in the detail", () => {
  const changedRow = () => ({
    ...build.cr(),
    ref: "gh-2:acme/cli:5",
    status: "reviewed" as const,
    last_reviewed_head: "c3a9f001",
    changed_since_review: true,
  });

  test("the latest review of a changed change request offers Review changes", () => {
    const d = detailModel(fixtures.reviewDetail, now, T, { queue: [changedRow()], latestIds: latestReviewIds(fixtures.reviews) });
    expect(d.members[0]!.newChanges).toBe(true);
  });

  test("an older review does not", () => {
    const newer = build.review({ id: 50, members: fixtures.reviewDetail.members });
    const d = detailModel(fixtures.reviewDetail, now, T, {
      queue: [changedRow()],
      latestIds: latestReviewIds([newer, ...fixtures.reviews]),
    });
    expect(d.members[0]!.newChanges).toBe(false);
  });

  test("unchanged, or not in the queue, does not", () => {
    const ids = latestReviewIds(fixtures.reviews);
    expect(detailModel(fixtures.reviewDetail, now, T, { queue: [{ ...changedRow(), changed_since_review: false }], latestIds: ids }).members[0]!.newChanges).toBe(false);
    expect(detailModel(fixtures.reviewDetail, now, T, { queue: [], latestIds: ids }).members[0]!.newChanges).toBe(false);
    expect(detailModel(fixtures.reviewDetail, now, T).members[0]!.newChanges).toBe(false);
  });

  test("latestReviewIds keeps the newest review per ref", () => {
    const ids = latestReviewIds([build.review({ id: 40 }), build.review({ id: 41 }), build.review({ id: 39 })]);
    expect(ids.get(build.review().members[0]!.ref)).toBe(41);
  });
});

describe("approve errors", () => {
  test("head-moved says to review again and offers Review changes", () => {
    expect(approveErrorView(new ApiError(409, "head-moved", "the head moved since the review (88aa0f31 -> 9f2c1ab0); review it first"))).toEqual({
      text: "New commits since this review; review again before approving.",
      offerReviewChanges: true,
    });
  });
  test("other errors show the service's message", () => {
    expect(approveErrorView(new ApiError(409, "conflict", "the latest review posted a blocker"))).toEqual({
      text: "the latest review posted a blocker",
      offerReviewChanges: false,
    });
  });
});

describe("undo result", () => {
  test("deleted and kept", () => {
    expect(undoResultText({ deleted: 3, kept_with_replies: ["502"] })).toBe("Deleted 3 comments. Kept 1 because it has replies.");
    expect(undoResultText({ deleted: 1, kept_with_replies: ["1", "2"] })).toBe("Deleted 1 comment. Kept 2 because they have replies.");
    expect(undoResultText({ deleted: 2, kept_with_replies: [] })).toBe("Deleted 2 comments.");
    expect(undoResultText({ deleted: 0, kept_with_replies: [] })).toBe("Nothing to delete.");
  });

  test("errors", () => {
    expect(undoErrorText(new ApiError(409, "no-write-token", "the connection has no write token"))).toBe(
      "No write token on this review's connection, so its comments can't be deleted.",
    );
    expect(undoErrorText(new ApiError(409, "conflict", "review 41 is undone"))).toBe("review 41 is undone");
  });

  test("an undone review in the list", () => {
    expect(listItem(build.review({ status: "undone" }), now, T)).toMatchObject({
      when: "08:21, undone",
      badge: { kind: "status", badge: { label: "Undone", tone: "grey", hollow: true } },
    });
  });
});

test("nextBefore", () => {
  const full = Array.from({ length: 50 }, (_, i) => build.review({ id: 56 - i }));
  expect(nextBefore([full])).toBe(7);
  expect(nextBefore([full, [build.review({ id: 3 })]])).toBeNull();
  expect(nextBefore([])).toBeNull();
});
