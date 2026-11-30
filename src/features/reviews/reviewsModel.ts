import type { Comment, ReviewDetail, ReviewRow } from "../../api/types";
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

export function detailModel(d: ReviewDetail, now: Date, timeoutS: number) {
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
    actions: { retry: d.status === "failed" || d.status === "stalled", undo: d.status === "done" && d.comment_count > 0 },
    members: d.members.map((m) => ({
      ref: m.ref,
      display: m.display_ref,
      title: m.title,
      head: m.head,
      hostKind: m.host_kind,
      approve: {
        label: `Approve on ${hostName(m.host_kind)}`,
        disabled: !m.can_write,
        why: m.can_write ? null : "This connection has no write token",
      },
    })),
    comments,
    answered: d.comments.filter((c) => c.outcome !== "open").length,
    problem: d.nothing_landed ? "Every post failed: nothing reached the host." : d.status === "failed" ? (d.error ?? "The review failed.") : null,
    logTail: d.log_tail,
  };
}

/** The `before` cursor for the next page, or null when the last page was short. */
export function nextBefore(pages: ReviewRow[][], limit = PAGE_SIZE): number | null {
  const last = pages[pages.length - 1];
  if (!last || last.length < limit) return null;
  return last[last.length - 1]!.id;
}
