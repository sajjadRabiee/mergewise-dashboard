export type SseEvent = { event: string; data: unknown };
export type StreamStatus = "connecting" | "open" | "down";

/** Incremental `text/event-stream` parser: feed it chunks, get back the events that completed. */
export function createSseParser(): { push(chunk: string): SseEvent[] } {
  let buffer = "";
  return {
    push(chunk) {
      buffer += chunk.replace(/\r\n?/g, "\n");
      const out: SseEvent[] = [];
      let end: number;
      while ((end = buffer.indexOf("\n\n")) >= 0) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        let event = "message";
        const data: string[] = [];
        for (const line of block.split("\n")) {
          if (!line || line.startsWith(":")) continue;
          const colon = line.indexOf(":");
          const field = colon < 0 ? line : line.slice(0, colon);
          const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
          if (field === "event") event = value;
          else if (field === "data") data.push(value);
        }
        if (data.length === 0) continue;
        const text = data.join("\n");
        let parsed: unknown = text;
        try {
          parsed = JSON.parse(text);
        } catch {
          // keep the raw string
        }
        out.push({ event, data: parsed });
      }
      return out;
    },
  };
}

const DELAYS = [1000, 2000, 5000, 10000, 30000];

/** Reconnect delay after `attempt` failed or short-lived connections. */
export function nextDelay(attempt: number): number {
  return DELAYS[Math.min(attempt, DELAYS.length - 1)]!;
}

/** A connection that lived at least this long resets the backoff. */
const HEALTHY_MS = 30_000;
/** The service sends a heartbeat every 15 s; this much silence means the connection is dead. */
const IDLE_MS = 45_000;

export type EventStreamOptions = {
  url: string;
  token: string;
  fetchImpl?: typeof fetch;
  signal: AbortSignal;
  onEvent(e: SseEvent): void;
  onStatus(s: StreamStatus): void;
  onUnauthorized(): void;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  idleMs?: number;
};

/**
 * Follows the service's event stream until aborted, reconnecting with backoff.
 * Uses fetch rather than EventSource, which cannot send the Authorization header.
 */
export async function runEventStream(o: EventStreamOptions): Promise<void> {
  const fetchImpl = o.fetchImpl ?? ((...a) => fetch(...a));
  const sleep = o.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  const now = o.now ?? Date.now;
  let attempt = 0;
  while (!o.signal.aborted) {
    o.onStatus("connecting");
    const started = now();
    // One controller per connection: aborted by the caller, or when the stream goes silent for idleMs.
    const conn = new AbortController();
    const stop = () => conn.abort();
    o.signal.addEventListener("abort", stop);
    let idle: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(idle);
      idle = setTimeout(stop, o.idleMs ?? IDLE_MS);
    };
    try {
      const res = await fetchImpl(o.url, {
        headers: { Authorization: `Bearer ${o.token}`, Accept: "text/event-stream" },
        signal: conn.signal,
      });
      if (res.status === 401) {
        o.onUnauthorized();
        return;
      }
      if (res.ok && res.body) {
        o.onStatus("open");
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        conn.signal.addEventListener("abort", () => void reader.cancel().catch(() => {}));
        const parser = createSseParser();
        arm();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          arm();
          for (const e of parser.push(value)) o.onEvent(e);
        }
      }
    } catch {
      // network failure, abort or idle timeout; handled below
    } finally {
      clearTimeout(idle);
      o.signal.removeEventListener("abort", stop);
    }
    if (o.signal.aborted) return;
    o.onStatus("down");
    if (now() - started >= HEALTHY_MS) attempt = 0;
    await sleep(nextDelay(attempt++));
  }
}
