import type { ChangeRequestRow, ChangeRequestStatus, HostKind, ReviewRow } from "../../api/types";
import { crStatus, type Badge } from "../../lib/status";
import { formatClock, formatDuration, secondsSince } from "../../lib/time";

export type QueueFilter = "all" | "waiting" | "reviewing" | "needs-you";
export const FILTERS: { value: QueueFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "waiting", label: "Waiting" },
  { value: "reviewing", label: "Reviewing" },
  { value: "needs-you", label: "Needs you" },
];

const IN_FILTER: Record<Exclude<QueueFilter, "all">, ChangeRequestStatus[]> = {
  waiting: ["settle", "due", "requested"],
  reviewing: ["running"],
  "needs-you": ["failed", "baseline"],
};

const RANK: Record<ChangeRequestStatus, number> = {
  running: 0,
  requested: 1,
  due: 2,
  settle: 3,
  failed: 4,
  baseline: 5,
  reviewed: 6,
  unknown: 7,
};

/** "Review now" always asks for a full review; it reads "Full review" once the change request was reviewed. */
export type QueueAction =
  | { kind: "review-now"; label: "Review now" | "Full review"; disabled?: boolean }
  | { kind: "review-changes" }
  | { kind: "retry"; reviewId: number }
  | { kind: "open-review"; reviewId: number }
  | { kind: "none" };

export type QueueRow = {
  ref: string;
  display: string;
  title: string;
  author: string;
  hostKind: HostKind;
  webUrl: string;
  head: string;
  draft: boolean;
  badge: Badge;
  /** New pushes since the last review (not shown while a review runs). */
  newChanges: boolean;
  /** The Settles cell: main text, countdown fill, and a second line ("Last reviewed at <sha>") for rows with new changes. */
  settle: { text: string; pct: number | null; note: string | null };
  set: "start" | "middle" | "end" | null;
  linkedTo: string[];
  action: QueueAction;
  /** The full review, offered in a secondary menu when the primary action is Review changes. */
  more: { kind: "review-full"; label: "Review now" | "Full review" } | null;
};

/** Shown instead of "Reviewed" when the API says reviewed but there are pushes since. */
const NEW_CHANGES: Badge = { label: "New changes", tone: "blue" };

const has = (r: ReviewRow, ref: string) => r.members.some((m) => m.ref === ref);

function settleOf(cr: ChangeRequestRow, now: Date, nextTick: string | null, failedId: number | undefined): { text: string; pct: number | null } {
  const settledAt = cr.head_seen_at ? new Date(new Date(cr.head_seen_at).getTime() + cr.settle_s * 1000) : null;
  switch (cr.status) {
    case "settle": {
      if (!cr.head_seen_at || !settledAt) return { text: "At the next check", pct: null };
      const elapsed = secondsSince(cr.head_seen_at, now);
      const left = cr.settle_s - elapsed;
      if (left <= 0) return { text: "At the next check", pct: 100 };
      const pct = cr.settle_s ? Math.round((elapsed / cr.settle_s) * 1000) / 10 : 100;
      return { text: `${formatDuration(left)} left, at ${formatClock(settledAt.toISOString())}`, pct };
    }
    case "requested":
    case "due":
      return { text: nextTick ? `At the next check, ${formatClock(nextTick)}` : "At the next check", pct: null };
    case "running":
      return { text: settledAt ? `Settled ${formatClock(settledAt.toISOString())}` : "", pct: null };
    case "failed":
      return { text: failedId !== undefined ? `Review ${failedId} failed` : "Review failed", pct: null };
    case "baseline":
      return { text: "Not reviewed automatically", pct: null };
    case "reviewed":
      return { text: "Reviewed at this head", pct: null };
    default:
      return { text: "", pct: null };
  }
}

const fullLabel = (cr: ChangeRequestRow) => (cr.last_reviewed_head ? "Full review" : "Review now");

function actionOf(cr: ChangeRequestRow, reviews: ReviewRow[], failedId: number | undefined): QueueAction {
  switch (cr.status) {
    case "running": {
      const r = reviews.find((x) => x.status === "running" && has(x, cr.ref));
      return r ? { kind: "open-review", reviewId: r.id } : { kind: "none" };
    }
    case "failed":
      return failedId !== undefined ? { kind: "retry", reviewId: failedId } : { kind: "review-now", label: fullLabel(cr) };
    case "requested":
      return { kind: "review-now", label: fullLabel(cr), disabled: true };
    case "unknown":
      return { kind: "none" };
    default:
      return cr.changed_since_review ? { kind: "review-changes" } : { kind: "review-now", label: fullLabel(cr) };
  }
}

/** The queue as rows: sorted by what happens next, linked sets kept together, with the action each row offers. */
export function queueRows(
  queue: ChangeRequestRow[],
  reviews: ReviewRow[],
  now: Date,
  filter: QueueFilter,
  nextTick: string | null,
): { rows: QueueRow[]; counts: Record<QueueFilter, number> } {
  const byRef = new Map(queue.map((cr) => [cr.ref, cr]));
  const settleLeft = (cr: ChangeRequestRow) =>
    cr.status === "settle" && cr.head_seen_at ? cr.settle_s - secondsSince(cr.head_seen_at, now) : 0;
  const key = (cr: ChangeRequestRow) => [RANK[cr.status] ?? 9, settleLeft(cr)] as const;
  const cmp = (a: readonly [number, number], b: readonly [number, number]) => a[0] - b[0] || a[1] - b[1];

  // Group by set, then order groups by their best member.
  const groups = new Map<string, ChangeRequestRow[]>();
  for (const cr of queue) {
    const g = [...cr.set_refs].filter((r) => byRef.has(r)).sort().join("\n") || cr.ref;
    groups.set(g, [...(groups.get(g) ?? []), cr]);
  }
  const ordered = [...groups.values()]
    .map((members) => members.sort((a, b) => cmp(key(a), key(b))))
    .sort((a, b) => cmp(key(a[0]!), key(b[0]!)));

  const rows: QueueRow[] = [];
  for (const members of ordered) {
    members.forEach((cr, i) => {
      const failed = reviews
        .filter((r) => (r.status === "failed" || r.status === "stalled") && has(r, cr.ref))
        .sort((a, b) => b.id - a.id)[0];
      const action = actionOf(cr, reviews, failed?.id);
      // New pushes since the last review: never claim this head was reviewed.
      const changedNote =
        cr.changed_since_review && cr.last_reviewed_head ? `Last reviewed at ${cr.last_reviewed_head}` : null;
      rows.push({
        ref: cr.ref,
        display: cr.display_ref,
        title: cr.title,
        author: cr.author,
        hostKind: cr.host_kind,
        webUrl: cr.web_url,
        head: cr.head,
        draft: cr.draft,
        badge: changedNote && cr.status === "reviewed" ? NEW_CHANGES : crStatus(cr.status),
        settle:
          changedNote && cr.status === "reviewed"
            ? { text: changedNote, pct: null, note: null }
            : { ...settleOf(cr, now, nextTick, failed?.id), note: changedNote },
        set: members.length < 2 ? null : i === 0 ? "start" : i === members.length - 1 ? "end" : "middle",
        // Later rows of a set name the rows above them; the bar marks the set as a whole.
        linkedTo: members.slice(0, i).map((m) => m.display_ref),
        action,
        newChanges: cr.changed_since_review && cr.status !== "running",
        more: action.kind === "review-changes" ? { kind: "review-full", label: fullLabel(cr) } : null,
      });
    });
  }

  const counts: Record<QueueFilter, number> = { all: queue.length, waiting: 0, reviewing: 0, "needs-you": 0 };
  for (const cr of queue) {
    for (const f of Object.keys(IN_FILTER) as (keyof typeof IN_FILTER)[]) if (IN_FILTER[f].includes(cr.status)) counts[f]++;
  }
  const shown = filter === "all" ? rows : rows.filter((r) => IN_FILTER[filter].includes(byRef.get(r.ref)!.status));
  return { rows: shown, counts };
}
