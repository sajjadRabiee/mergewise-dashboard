import { useEffect, useRef, useState } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { Auth } from "./auth";
import { apiRoot } from "./client";
import { keys } from "./keys";
import { runEventStream, type SseEvent, type StreamStatus } from "./sse";

export function invalidateFor(qc: QueryClient, e: SseEvent): void {
  // cancelRefetch: false lets a burst of events share the fetch already in flight instead of restarting it.
  const inv = (queryKey: readonly unknown[]) => void qc.invalidateQueries({ queryKey: [...queryKey] }, { cancelRefetch: false });
  switch (e.event) {
    case "state-changed":
      inv(keys.state);
      inv(keys.reviews);
      inv(keys.connections);
      inv(keys.lessons);
      inv(keys.settings);
      break;
    case "review-started":
    case "review-finished": {
      inv(keys.state);
      inv(keys.reviews);
      const id = (e.data as { review_id?: unknown })?.review_id;
      if (typeof id === "number") inv(keys.review(id));
      break;
    }
    case "tick":
      inv(keys.state);
      break;
  }
}

/** Keeps query caches fresh from `/events`. Returns the stream's status. */
export function useEvents(auth: Auth | null, onUnauthorized: () => void, fetchImpl?: typeof fetch): StreamStatus {
  const qc = useQueryClient();
  const [status, setStatus] = useState<StreamStatus>("connecting");
  const unauthorized = useRef(onUnauthorized);
  unauthorized.current = onUnauthorized;
  const baseUrl = auth?.baseUrl;
  const token = auth?.token;

  useEffect(() => {
    if (token === undefined || baseUrl === undefined) return;
    const ctrl = new AbortController();
    let connectedBefore = false;
    void runEventStream({
      url: `${apiRoot(baseUrl)}/events`,
      token,
      fetchImpl,
      signal: ctrl.signal,
      onEvent: (e) => invalidateFor(qc, e),
      onStatus: (s) => {
        // Events sent while the stream was down are lost: on every reconnect, refetch everything.
        if (s === "open" && connectedBefore) void qc.invalidateQueries();
        if (s === "open") connectedBefore = true;
        setStatus(s);
      },
      onUnauthorized: () => unauthorized.current(),
    });
    return () => ctrl.abort();
  }, [qc, baseUrl, token, fetchImpl]);

  return status;
}
