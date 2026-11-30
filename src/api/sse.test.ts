import { describe, expect, test } from "vitest";
import examples from "../test/examples.json";
import { createSseParser, nextDelay, runEventStream, type SseEvent } from "./sse";
import { fakeFetch, json } from "../test/fixtures";

describe("createSseParser", () => {
  test("parses the contract example", () => {
    const events = createSseParser().push(examples.getEvents as string);
    expect(events).toHaveLength(4);
    expect(events[0]).toEqual({ event: "state-changed", data: {} });
    expect(events[1]).toEqual({
      event: "review-started",
      data: { review_id: 42, refs: ["gl-1:acme/api:12", "gl-1:acme/web:31"] },
    });
  });

  test("buffers split chunks", () => {
    const p = createSseParser();
    expect(p.push("event: tick\nda")).toEqual([]);
    expect(p.push('ta: {"at":"x","seen":4,"due":0}\n\n')).toEqual([
      { event: "tick", data: { at: "x", seen: 4, due: 0 } },
    ]);
  });

  test("ignores ping comments", () => {
    expect(createSseParser().push(": ping\n\n")).toEqual([]);
  });

  test("handles CRLF, multi-line data and non-JSON data", () => {
    expect(createSseParser().push("data: a\r\ndata: b\r\n\r\n")).toEqual([{ event: "message", data: "a\nb" }]);
  });
});

test("nextDelay", () => {
  expect([0, 1, 2, 3, 4, 9].map(nextDelay)).toEqual([1000, 2000, 5000, 10000, 30000, 30000]);
});

const stream = (text: string) => () =>
  new Response(text, { status: 200, headers: { "Content-Type": "text/event-stream" } });

describe("runEventStream", () => {
  test("stream that closes quickly backs off", async () => {
    const ctrl = new AbortController();
    const f = fakeFetch(stream("event: tick\ndata: {}\n\n"));
    const slept: number[] = [];
    const got: SseEvent[] = [];
    await runEventStream({
      url: "http://x/api/v1/events",
      token: "t",
      fetchImpl: f.impl,
      signal: ctrl.signal,
      onEvent: (e) => got.push(e),
      onStatus: () => {},
      onUnauthorized: () => {},
      sleep: async (ms) => {
        slept.push(ms);
        if (slept.length === 3) ctrl.abort();
      },
    });
    expect(slept).toEqual([1000, 2000, 5000]);
    expect(got).toHaveLength(3);
    expect(f.calls[0]!.headers.get("Authorization")).toBe("Bearer t");
  });

  test("status goes open while the stream is read, down when it closes", async () => {
    const ctrl = new AbortController();
    const statuses: string[] = [];
    await runEventStream({
      url: "http://x/api/v1/events",
      token: "t",
      fetchImpl: fakeFetch(stream("event: tick\ndata: {}\n\n")).impl,
      signal: ctrl.signal,
      onEvent: () => {},
      onStatus: (s) => statuses.push(s),
      onUnauthorized: () => {},
      sleep: async () => ctrl.abort(),
    });
    expect(statuses).toEqual(["connecting", "open", "down"]);
  });

  test("a stream that goes silent past idleMs is dropped and retried", async () => {
    const ctrl = new AbortController();
    const statuses: string[] = [];
    const silent = () => new Response(new ReadableStream({ start() {} }), { status: 200 });
    await runEventStream({
      url: "http://x/api/v1/events",
      token: "t",
      fetchImpl: fakeFetch(silent).impl,
      signal: ctrl.signal,
      idleMs: 30,
      onEvent: () => {},
      onStatus: (s) => statuses.push(s),
      onUnauthorized: () => {},
      sleep: async () => ctrl.abort(),
    });
    expect(statuses).toEqual(["connecting", "open", "down"]);
  });

  test("401 stops and reports", async () => {
    const f = fakeFetch(json(401, { error: { code: "unauthorized", message: "no" } }));
    let unauthorized = 0;
    await runEventStream({
      url: "http://x/api/v1/events",
      token: "t",
      fetchImpl: f.impl,
      signal: new AbortController().signal,
      onEvent: () => {},
      onStatus: () => {},
      onUnauthorized: () => unauthorized++,
      sleep: async () => {},
    });
    expect(unauthorized).toBe(1);
    expect(f.calls).toHaveLength(1);
  });

  test("network error reports down and retries", async () => {
    const ctrl = new AbortController();
    const f = fakeFetch(new TypeError("Failed to fetch"));
    const statuses: string[] = [];
    await runEventStream({
      url: "http://x/api/v1/events",
      token: "t",
      fetchImpl: f.impl,
      signal: ctrl.signal,
      onEvent: () => {},
      onStatus: (s) => statuses.push(s),
      onUnauthorized: () => {},
      sleep: async () => ctrl.abort(),
    });
    expect(statuses).toEqual(["connecting", "down"]);
  });
});
