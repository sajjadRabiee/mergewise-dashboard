import type { Auth } from "../api/auth";
import { ApiError } from "../api/client";
import type { State } from "../api/types";
import type { StreamStatus } from "../api/sse";
import type { Badge } from "../lib/status";
import { formatDuration, secondsUntil } from "../lib/time";

export function navCounts(s: State) {
  return {
    queue: s.queue.length,
    reviewsRunning: s.reviews.filter((r) => r.status === "running").length,
    connections: s.connections.length,
    connectionErrors: s.connections.filter((c) => c.last_error).length,
  };
}

const countdown = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function serviceCard(s: State, now: Date): { mode: "watching" | "paused"; line: string; sub: string } {
  if (s.service.paused) return { mode: "paused", line: "Paused", sub: s.service.pause_reason || "No new checks." };
  const left = secondsUntil(s.service.next_tick_at, now);
  const sub =
    left === null || left <= 0
      ? "Checking now"
      : `Next check in ${countdown(left)}, every ${formatDuration(s.service.settings.tick_s)}`;
  return { mode: "watching", line: "Watching", sub };
}

/** What failed, in words a person can act on. Null when there is no error. */
export function connectionBanner(err: unknown, baseUrl: string): string | null {
  if (!err) return null;
  if (!(err instanceof ApiError)) return err instanceof Error ? err.message : String(err);
  const at = `the mergewise service at ${baseUrl || "this address"}`;
  if (err.code === "network") {
    return `Can't reach ${at}. It isn't running, the address is wrong, or the browser blocked the request.`;
  }
  if (err.code === "unreachable") return `No answer from ${at} (${err.status}). It isn't running, or the address is wrong.`;
  const own = !err.code.startsWith("http-"); // the service's own {error: {code, message}}
  const The = at[0]!.toUpperCase() + at.slice(1);
  if (err.status >= 500) return `${The} failed (${err.status})${own ? `: ${err.message}` : "."}`;
  return `${The} refused the request (${err.status})${own ? `: ${err.message}` : "."}`;
}

export const UNAUTHORIZED_MESSAGE = "The service answered 401: the token is wrong. Paste it again from the api-token file.";

export type AuthState = { auth: Auth | null; message: string | null };
export type AuthEvent = { type: "saved"; auth: Auth } | { type: "unauthorized" } | { type: "forget" };

export function authReducer(_s: AuthState, ev: AuthEvent): AuthState {
  switch (ev.type) {
    case "saved":
      return { auth: ev.auth, message: null };
    case "unauthorized":
      return { auth: null, message: UNAUTHORIZED_MESSAGE };
    case "forget":
      return { auth: null, message: null };
  }
}

/** Whether the event stream is connected ("Live") or the dashboard is falling back to its 60 s refresh. */
export function liveBadge(status: StreamStatus): { badge: Badge; title: string } {
  return status === "open"
    ? { badge: { label: "Live", tone: "green" }, title: "Updates arrive as they happen." }
    : {
        badge: { label: "Polling", tone: "grey", hollow: true },
        title: "No live connection to the service. The status refreshes every 60 s; everything refreshes when it reconnects.",
      };
}
