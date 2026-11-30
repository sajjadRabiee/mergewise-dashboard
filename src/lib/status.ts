import type { ChangeRequestStatus, Comment, ReviewRow, ReviewStatus, Verdict } from "../api/types";

export type Tone = "mark" | "blue" | "slate" | "green" | "orange" | "red" | "purple" | "grey";
export type Badge = { label: string; tone: Tone; hollow?: boolean };

type Severity = Comment["severity"];
type Outcome = Comment["outcome"];

const b = (label: string, tone: Tone, hollow = false): Badge => (hollow ? { label, tone, hollow } : { label, tone });

const CR: Record<ChangeRequestStatus, Badge> = {
  requested: b("Review now asked", "blue"),
  due: b("Due next check", "blue"),
  settle: b("Settling", "slate", true),
  running: b("Reviewing", "mark"),
  reviewed: b("Reviewed", "green"),
  baseline: b("Seen before connecting", "grey", true),
  failed: b("Failed", "red"),
  unknown: b("Unknown", "grey", true),
};

const REVIEW: Record<ReviewStatus, Badge> = {
  queued: b("Queued", "blue"),
  running: b("Reviewing", "mark"),
  done: b("Done", "green"),
  stalled: b("Stalled", "purple"),
  failed: b("Failed", "red"),
  "skipped-closed": b("Skipped, closed", "grey", true),
  "skipped-head-moved": b("Skipped, new push", "grey", true),
  baseline: b("Baseline", "grey", true),
  undone: b("Undone", "grey", true),
};

const VERDICT: Record<NonNullable<Verdict>, Badge> = {
  none: b("No issues", "green"),
  needs_changes: b("Needs changes", "orange"),
  critical: b("Critical", "red"),
};

const SEVERITY: Record<Severity, Badge> = {
  blocker: b("Blocker", "red"),
  major: b("Major", "orange"),
  minor: b("Minor", "blue"),
  nit: b("Nit", "grey"),
};

const OUTCOME: Record<Outcome, Badge> = {
  open: b("Open", "grey"),
  accepted: b("Accepted", "green"),
  rejected: b("Rejected", "red"),
  answered: b("Answered", "blue"),
  ignored: b("Ignored", "grey"),
};

const keysOf = <K extends string>(r: Record<K, unknown>) => Object.keys(r) as K[];
export const CR_STATUSES = keysOf(CR);
export const REVIEW_STATUSES = keysOf(REVIEW);
export const VERDICTS = keysOf(VERDICT);
export const SEVERITIES = keysOf(SEVERITY);
export const OUTCOMES = keysOf(OUTCOME);

export const crStatus = (s: ChangeRequestStatus): Badge => CR[s] ?? CR.unknown;
export const reviewStatus = (s: ReviewStatus): Badge => REVIEW[s] ?? b(s, "grey", true);
export const verdictBadge = (v: Verdict): Badge | null => (v ? VERDICT[v] : null);
// A newer service may send values this dashboard doesn't know yet: show them neutrally rather than crash.
export const severity = (s: Severity): Badge => SEVERITY[s] ?? b(String(s), "grey");
export const outcome = (o: Outcome): Badge => OUTCOME[o] ?? b(String(o), "grey");

/** A finished review shows its verdict; anything else shows its status. */
export function reviewBadge(r: Pick<ReviewRow, "status" | "verdict">): { kind: "verdict" | "status"; badge: Badge } {
  const v = r.status === "done" ? verdictBadge(r.verdict) : null;
  return v ? { kind: "verdict", badge: v } : { kind: "status", badge: reviewStatus(r.status) };
}
