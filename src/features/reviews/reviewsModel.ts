import { ApiError } from "../../api/client";
import type { ChangeRequestRow, Comment, ReviewDetail, ReviewRow, UndoResult } from "../../api/types";
import { outcome, reviewBadge, severity, type Badge } from "../../lib/status";
import { formatClock, formatDuration, formatDurationExact, formatWhen, secondsSince } from "../../lib/time";
import { hostName } from "../connections/connectionsModel";

export const PAGE_SIZE = 50;

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const commentsText = (n: number) => (n === 0 ? "no comments" : plural(n, "comment"));

export function listItem(r: ReviewRow, now: Date, timeoutS: number) {
  const first = r.members[0];
  const at = r.finished_at ?? r.started_at;
  let when: string;
  if (r.status === "running" && r.started_at) {
    const herdr = r.session?.kind === "herdr" ? ", in Herdr" : "";
    when = `Started ${formatClock(r.started_at)}, ${formatDuration(secondsSince(r.started_at, now))} so far${herdr}`;
  } else if (r.status === "done" && at) {
    when = `${formatWhen(at, now)}, ${commentsText(r.comment_count)}`;
  } else if (r.status === "failed" && at) {
    when = `${formatWhen(at, now)}, ${r.error ?? "failed"}`;
  } else if (r.status === "undone" && at) {
    when = `${formatWhen(at, now)}, undone`;
  } else if (r.status === "stalled" && r.started_at) {
    when = `${formatWhen(r.started_at, now)}, ran past ${formatDuration(timeoutS)}`;
  } else {
    when = at ? formatWhen(at, now) : "Not started yet";
  }
  return {
    id: r.id,
    lead: first?.display_ref ?? `Review ${r.id}`,
    more: Math.max(0, r.members.length - 1),
    title: first?.title ?? "",
    badge: reviewBadge(r),
    when,
  };
}

export type CommentView = {
  id: number;
  sev: Badge;
  where: string;
  meta: string[];
  body: string;
  outcome: Badge & { at: string | null };
  rule: string | null;
  webUrl: string | null;
  hostName: "GitHub" | "GitLab" | null;
  display: string;
};

/** The newest review id for each change request ref, from rows newest-first or in any order. */
export function latestReviewIds(reviews: ReviewRow[]): Map<string, number> {
  const ids = new Map<string, number>();
  for (const r of reviews) for (const m of r.members) if ((ids.get(m.ref) ?? -1) < r.id) ids.set(m.ref, r.id);
  return ids;
}

export type DetailContext = { queue: ChangeRequestRow[]; latestIds: Map<string, number> };

export function detailModel(d: ReviewDetail, now: Date, timeoutS: number, ctx?: DetailContext) {
  const queueRow = new Map((ctx?.queue ?? []).map((cr) => [cr.ref, cr]));
  const facts: string[] = [];
  if (d.started_at && d.finished_at) {
    facts.push(
      `Started ${formatClock(d.started_at)}, finished ${formatClock(d.finished_at)} (${formatDurationExact(secondsSince(d.started_at, new Date(d.finished_at)))})`,
    );
  } else if (d.started_at) {
    facts.push(`Started ${formatClock(d.started_at)}, ${formatDuration(secondsSince(d.started_at, now))} so far`);
  } else {
    facts.push("Not started yet");
  }
  if (d.status === "done") facts.push(d.comment_count === 0 ? "No comments posted" : `${plural(d.comment_count, "comment")} posted`);
  if (d.status === "stalled") facts.push(`Ran past the ${formatDuration(timeoutS)} limit`);
  if (d.session?.kind === "headless") facts.push("Ran headless");
  if (d.session?.kind === "herdr") facts.push(d.session.terminal ? `In Herdr terminal ${d.session.terminal}` : "In Herdr");

  const hostOf = new Map(d.members.map((m) => [m.ref, m.host_kind]));
  const comments: CommentView[] = d.comments.map((c: Comment) => {
    const kind = hostOf.get(c.ref);
    const meta = [c.pass, `${c.confidence} confidence`, c.kind === "question" ? "Question" : null].filter(
      (x): x is string => Boolean(x),
    );
    return {
      id: c.id,
      sev: severity(c.severity),
      where: c.path ? (c.line !== null ? `${c.path}:${c.line}` : c.path) : "General comment",
      meta,
      body: c.body,
      outcome: { ...outcome(c.outcome), at: c.outcome_at ? formatWhen(c.outcome_at, now) : null },
      rule: c.rule,
      webUrl: c.web_url,
      hostName: kind ? hostName(kind) : null,
      display: c.display_ref,
    };
  });

  return {
    id: d.id,
    title: d.members[0]?.title ?? d.members[0]?.display_ref ?? `Review ${d.id}`,
    kind: `Review ${d.id}, ${d.kind === "auto" ? "automatic" : "manual"}`,
    badge: reviewBadge(d),
    facts,
    actions: {
      retry: d.status === "failed" || d.status === "stalled",
      undo:
        d.status !== "done"
          ? null
          : d.members.some((m) => m.can_write)
            ? { disabled: false, why: null }
            : { disabled: true, why: NO_WRITE_TOKEN },
    },
    undoConfirm: undoConfirmText(d),
    members: d.members.map((m) => ({
      ref: m.ref,
      display: m.display_ref,
      title: m.title,
      head: m.head,
      hostKind: m.host_kind,
      /** This is the change request's latest review and it has new pushes since: offer Review changes. */
      newChanges: Boolean(
        queueRow.get(m.ref)?.changed_since_review &&
          queueRow.get(m.ref)?.status !== "running" &&
          ctx?.latestIds.get(m.ref) === d.id,
      ),
      approve: {
        label: `Approve on ${hostName(m.host_kind)}`,
        disabled: !m.can_write,
        why: m.can_write ? null : "This connection has no write token",
        confirm:
          `Approve ${m.display_ref} on ${hostName(m.host_kind)}? mergewise approves it with this connection's write ` +
          `token, so the approval shows on ${hostName(m.host_kind)} under that account. You can't take it back from here.`,
      },
    })),
    comments,
    answered: d.comments.filter((c) => c.outcome !== "open").length,
    problem: d.nothing_landed ? "Every post failed: nothing reached the host." : d.status === "failed" ? (d.error ?? "The review failed.") : null,
    logTail: d.log_tail,
  };
}

const NO_WRITE_TOKEN = "No write token on this review's connection, so its comments can't be deleted.";

function undoConfirmText(d: ReviewDetail): string {
  const hosts = new Set(d.members.map((m) => hostName(m.host_kind)));
  const where = hosts.size === 1 ? [...hosts][0] : "the host";
  const what = d.comment_count === 1 ? "its comment" : `its ${d.comment_count} comments`;
  const refs = d.members.map((m) => m.display_ref).join(", ");
  return (
    `Undo review ${d.id}? This deletes ${what} on ${where}, except comments that have replies, which are kept. ` +
    `${refs} won't be reviewed again until a new push or Review now.`
  );
}

export function undoResultText(r: UndoResult): string {
  const kept = r.kept_with_replies.length;
  if (r.deleted === 0 && kept === 0) return "Nothing to delete.";
  const parts = [`Deleted ${plural(r.deleted, "comment")}.`];
  if (kept) parts.push(`Kept ${kept} because ${kept === 1 ? "it has" : "they have"} replies.`);
  return parts.join(" ");
}

export function undoErrorText(e: Error): string {
  return e instanceof ApiError && e.code === "no-write-token" ? NO_WRITE_TOKEN : e.message;
}

/** The `before` cursor for the next page, or null when the last page was short. */
export function nextBefore(pages: ReviewRow[][], limit = PAGE_SIZE): number | null {
  const last = pages[pages.length - 1];
  if (!last || last.length < limit) return null;
  return last[last.length - 1]!.id;
}

/** What a failed approve tells the person. head-moved means new commits since the review: review them first. */
export function approveErrorView(e: Error): { text: string; offerReviewChanges: boolean } {
  if (e instanceof ApiError && e.code === "head-moved") {
    return { text: "New commits since this review; review again before approving.", offerReviewChanges: true };
  }
  return { text: e.message, offerReviewChanges: false };
}
