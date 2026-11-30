import type { ConnectionSummary, ReviewRow, RunRow, State } from "../../api/types";
import { errorText, hostName, pausedText } from "../connections/connectionsModel";
import { reviewBadge, type Badge } from "../../lib/status";
import { formatClock, formatDuration, formatWhen, secondsSince } from "../../lib/time";

export type NowPanel =
  | {
      kind: "running";
      title: string;
      extra: number;
      refs: string[];
      reviewId: number;
      started: string;
      session: string | null;
      elapsed: string;
      limit: string;
      pct: number;
    }
  | { kind: "paused"; reason: string | null }
  | { kind: "idle"; next: string | null };

export function runningReview(s: State): ReviewRow | undefined {
  const id = s.service.running_review_id;
  return (id !== null ? s.reviews.find((r) => r.id === id) : undefined) ?? s.reviews.find((r) => r.status === "running");
}

export function sessionText(r: Pick<ReviewRow, "session">, running: boolean): string | null {
  if (!r.session) return null;
  if (r.session.kind === "headless") return running ? "headless" : "Ran headless";
  return r.session.terminal ? `in Herdr terminal ${r.session.terminal}` : "in Herdr";
}

export function nowPanel(s: State, now: Date): NowPanel {
  if (s.service.paused) return { kind: "paused", reason: s.service.pause_reason };
  const r = runningReview(s);
  if (!r || !r.started_at) {
    return { kind: "idle", next: s.service.next_tick_at ? formatClock(s.service.next_tick_at) : null };
  }
  const first = r.members[0];
  const elapsedS = secondsSince(r.started_at, now);
  const limitS = s.service.settings.review_timeout_s;
  return {
    kind: "running",
    title: first?.title ?? first?.display_ref ?? `Review ${r.id}`,
    extra: Math.max(0, r.members.length - 1),
    refs: r.members.map((m) => m.display_ref),
    reviewId: r.id,
    started: formatClock(r.started_at),
    session: sessionText(r, true),
    elapsed: formatDuration(elapsedS),
    limit: formatDuration(limitS),
    pct: Math.min(100, Math.max(0, (elapsedS / limitS) * 100)),
  };
}

export type RailItem = {
  ref: string;
  display: string;
  label: string;
  pct: number;
  pickupPct: number | null;
  tone: "slate" | "blue";
};
export type Rail = { checks: { at: string; pct: number; next: boolean }[]; items: RailItem[]; later: number };

/** The coming checks and when each waiting change request settles, as percentages of a window from now. */
export function rail(s: State, now: Date, windowS = 1200): Rail {
  const t0 = now.getTime();
  const end = t0 + windowS * 1000;
  const pctOf = (t: number) => Math.round(((Math.max(t, t0) - t0) / (windowS * 1000)) * 10000) / 100;
  const checkTimes: number[] = [];
  if (!s.service.paused && s.service.next_tick_at) {
    const step = s.service.settings.tick_s * 1000;
    const first = new Date(s.service.next_tick_at).getTime();
    if (!(step > 0)) {
      if (first >= t0 && first <= end) checkTimes.push(first); // no interval known: only the next check
    } else {
      for (let t = first; t <= end; t += step) if (t >= t0) checkTimes.push(t);
    }
  }
  const pickup = (t: number) => {
    const c = checkTimes.find((x) => x >= t);
    return c === undefined ? null : pctOf(c);
  };
  const items: RailItem[] = [];
  let later = 0;
  for (const cr of s.queue) {
    if (cr.status === "requested" || cr.status === "due") {
      const p = checkTimes[0] === undefined ? null : pctOf(checkTimes[0]);
      items.push({
        ref: cr.ref,
        display: cr.display_ref,
        label: cr.status === "requested" ? "review now" : "due",
        pct: p ?? 0,
        pickupPct: p,
        tone: "blue",
      });
    } else if (cr.status === "settle" && cr.head_seen_at) {
      const settles = new Date(cr.head_seen_at).getTime() + cr.settle_s * 1000;
      if (settles > end) {
        later++;
        continue;
      }
      items.push({
        ref: cr.ref,
        display: cr.display_ref,
        label: `settles ${formatClock(new Date(Math.max(settles, t0)).toISOString())}`,
        pct: pctOf(settles),
        pickupPct: pickup(Math.max(settles, t0)),
        tone: "slate",
      });
    }
  }
  return { checks: checkTimes.map((t, i) => ({ at: formatClock(new Date(t).toISOString()), pct: pctOf(t), next: i === 0 })), items, later };
}

export function todayCounts(s: State) {
  const changed = s.queue.filter((cr) => cr.changed_since_review && cr.status !== "running").length;
  return {
    queue: s.queue.length,
    queueLabel: changed ? `in the queue, ${changed} with new changes` : "in the queue",
    ...s.service.today,
  };
}

export function latestReviews(s: State, now: Date, n = 4) {
  return s.reviews.slice(0, n).map((r) => {
    const first = r.members[0];
    const more = r.members.length > 1 ? ` +${r.members.length - 1}` : "";
    const at = r.finished_at ?? r.started_at;
    return {
      id: r.id,
      title: first?.title ?? `Review ${r.id}`,
      sub: `${first?.display_ref ?? ""}${more}`,
      comments:
        r.status !== "done" ? "" : r.comment_count === 0 ? "no comments" : `${r.comment_count} comment${r.comment_count === 1 ? "" : "s"}`,
      badge: reviewBadge(r),
      when: at ? formatWhen(at, now) : "",
    };
  });
}

const JOB = { review: "Check", learn: "Learn" } as const;

/** "seen=4 due=0" reads as "4 seen, 0 due". */
export function runLine(r: RunRow) {
  const job = JOB[r.job];
  const pairs = (r.result ?? "").split(/\s+/).filter(Boolean).map((p) => {
    const [k, v] = p.split("=");
    return v === undefined ? p : `${v} ${k}`;
  });
  const took = r.started_at && r.finished_at ? formatDuration(secondsSince(r.started_at, new Date(r.finished_at))) : "";
  return {
    id: r.id,
    at: r.started_at ? formatClock(r.started_at) : "",
    text: r.error ? `${job} failed: ${r.error}` : pairs.length ? `${job}: ${pairs.join(", ")}` : job,
    took,
    failed: Boolean(r.error),
  };
}

export function connectionMini(c: ConnectionSummary, now: Date) {
  const parts = [c.scope === "all" ? "All repos" : "Selected repos"];
  if (!c.has_write_token) parts.push("review only");
  if (c.last_ok_at) parts.push(`checked ${formatWhen(c.last_ok_at, now)}`);
  const status: Badge = c.last_error
    ? { label: "Error", tone: "red" }
    : c.paused_reason
      ? { label: "Paused", tone: "orange" }
      : { label: "OK", tone: "green" };
  return {
    id: c.id,
    label: c.label,
    hostKind: c.host_kind,
    sub: c.last_error
      ? errorText(c.last_error, hostName(c.host_kind))
      : c.paused_reason
        ? pausedText(c.paused_reason)
        : parts.join(", "),
    ok: !c.last_error && !c.paused_reason,
    status,
  };
}
