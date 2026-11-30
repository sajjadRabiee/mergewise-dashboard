import { describe, expect, test } from "vitest";
import { authReducer, connectionBanner, liveBadge, navCounts, serviceCard } from "./shellModel";
import { ApiError } from "../api/client";
import { fixtures } from "../test/fixtures";

const now = new Date("2026-11-30T10:00:30Z");

describe("shell model", () => {
  test("navCounts", () => {
    expect(navCounts(fixtures.state)).toEqual({ queue: 2, reviewsRunning: 1, connections: 2, connectionErrors: 0 });
  });

  test("serviceCard watching", () => {
    expect(serviceCard(fixtures.state, now)).toEqual({
      mode: "watching",
      line: "Watching",
      sub: "Next check in 4:30, every 5 min",
    });
  });

  test("serviceCard when the next check is due", () => {
    const s = fixtures.state;
    s.service.next_tick_at = "2026-11-30T09:59:00Z";
    expect(serviceCard(s, now).sub).toBe("Checking now");
    s.service.next_tick_at = null;
    expect(serviceCard(s, now).sub).toBe("Checking now");
  });

  test("serviceCard paused", () => {
    const s = fixtures.state;
    s.service.paused = true;
    s.service.pause_reason = "on holiday";
    expect(serviceCard(s, now)).toEqual({ mode: "paused", line: "Paused", sub: "on holiday" });
    s.service.pause_reason = null;
    expect(serviceCard(s, now).sub).toBe("No new checks.");
  });

  test("connectionBanner says what failed", () => {
    const at = "http://127.0.0.1:8766";
    expect(connectionBanner(null, "")).toBeNull();
    expect(connectionBanner(new ApiError(0, "network", "Failed to fetch"), at)).toBe(
      "Can't reach the mergewise service at http://127.0.0.1:8766. It isn't running, the address is wrong, or the browser blocked the request.",
    );
    expect(connectionBanner(new ApiError(502, "unreachable", "No answer from the service (502)."), "")).toBe(
      "No answer from the mergewise service at this address (502). It isn't running, or the address is wrong.",
    );
    expect(connectionBanner(new ApiError(500, "internal", "database is locked"), at)).toBe(
      "The mergewise service at http://127.0.0.1:8766 failed (500): database is locked",
    );
    expect(connectionBanner(new ApiError(500, "http-500", "The service answered 500."), at)).toBe(
      "The mergewise service at http://127.0.0.1:8766 failed (500).",
    );
    expect(connectionBanner(new ApiError(403, "bad-host", "requests must address 127.0.0.1 or localhost"), at)).toBe(
      "The mergewise service at http://127.0.0.1:8766 refused the request (403): requests must address 127.0.0.1 or localhost",
    );
    expect(connectionBanner(new Error("boom"), at)).toBe("boom");
    expect(connectionBanner(new ApiError(0, "network", "x"), at)).not.toContain("mergewise serve");
  });

  test("authReducer", () => {
    const auth = { baseUrl: "", token: "t" };
    expect(authReducer({ auth: null, message: null }, { type: "saved", auth })).toEqual({ auth, message: null });
    expect(authReducer({ auth, message: null }, { type: "unauthorized" })).toEqual({
      auth: null,
      message: "The service answered 401: the token is wrong. Paste it again from the api-token file.",
    });
    expect(authReducer({ auth, message: null }, { type: "forget" })).toEqual({ auth: null, message: null });
  });
});

test("liveBadge", () => {
  expect(liveBadge("open")).toEqual({
    badge: { label: "Live", tone: "green" },
    title: "Updates arrive as they happen.",
  });
  expect(liveBadge("down")).toEqual({
    badge: { label: "Polling", tone: "grey", hollow: true },
    title: "No live connection to the service. The status refreshes every 60 s; everything refreshes when it reconnects.",
  });
  expect(liveBadge("connecting").badge.label).toBe("Polling");
});
