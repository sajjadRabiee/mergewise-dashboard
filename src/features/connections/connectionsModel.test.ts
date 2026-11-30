import { describe, expect, test } from "vitest";
import { connectionFacts, connectionMeta, editBody, errorText, hostAddress, hostName, pausedText, testSummary } from "./connectionsModel";
import { fixtures } from "../../test/fixtures";

describe("connection helpers", () => {
  test("errorText", () => {
    expect(errorText("token-expired", "GitLab")).toBe("The token expired. GitLab answered 401.");
    expect(errorText("read-token-can-write", "GitHub")).toBe(
      "The read token can write. Create a read-only token and paste it again.",
    );
    expect(errorText("host-error 502", "GitHub")).toBe("Last check failed: host-error 502");
  });

  test("hostName and hostAddress", () => {
    expect(hostName("github")).toBe("GitHub");
    expect(hostName("gitlab")).toBe("GitLab");
    expect(hostAddress("https://gitlab.example.com/")).toBe("gitlab.example.com");
  });
});

describe("connectionFacts", () => {
  const now = new Date("2026-11-30T10:00:30Z");

  test("verified GitLab with a write token", () => {
    const c = fixtures.connections[0]!;
    expect(connectionFacts(c, now)).toEqual([
      { text: "Read token is read-only (checked)", tone: "ok" },
      { text: "Posts comments", tone: "ok" },
      { text: "Watching 2 repos: acme/api, acme/web", tone: "plain" },
      { text: "Last checked 10:00", tone: "faint" },
    ]);
    expect(connectionMeta(c, now)).toBe("alice on gitlab.example.com, added 1 Nov");
  });

  test("unverified GitHub, review only, all repos", () => {
    const c = { ...fixtures.createdConnection, has_write_token: false, scope: "all" as const, repos: [] };
    expect(connectionFacts(c, now)).toEqual([
      { text: "Read-only not verified (GitHub can't report it)", tone: "warn" },
      { text: "Review only: no write token, posts nothing", tone: "plain" },
      { text: "Watching all repos the token can see", tone: "plain" },
      { text: "Last checked 10:02", tone: "faint" },
    ]);
  });

  test("a read token that can write", () => {
    const c = { ...fixtures.connections[0]!, read_only: false };
    expect(connectionFacts(c, now)[0]).toEqual({ text: "The read token can write. Replace it with a read-only token.", tone: "bad" });
  });

  test("selected with no repos", () => {
    const c = { ...fixtures.connections[0]!, repos: [] };
    expect(connectionFacts(c, now)).toContainEqual({ text: "Watching no repos yet", tone: "warn" });
  });

  test("many repos are shortened", () => {
    const c = { ...fixtures.connections[0]!, repos: ["a/1", "a/2", "a/3", "a/4", "a/5"] };
    expect(connectionFacts(c, now)).toContainEqual({ text: "Watching 5 repos: a/1, a/2, a/3 and 2 more", tone: "plain" });
  });

  test("last error replaces last checked", () => {
    const c = { ...fixtures.connections[0]!, last_error: "token-expired" };
    const facts = connectionFacts(c, now);
    expect(facts[facts.length - 1]).toEqual({ text: "The token expired. GitLab answered 401.", tone: "bad" });
  });
});

test("testSummary", () => {
  expect(testSummary(fixtures.testResult, "GitLab")).toEqual({ tone: "ok", text: "Works. Signed in as alice." });
  expect(testSummary({ ...fixtures.testResult, ok: false, error: "token-expired" }, "GitLab")).toEqual({
    tone: "bad",
    text: "The token expired. GitLab answered 401.",
  });
});

test("editBody sends only what changed", () => {
  const c = fixtures.connections[0]!;
  const blank = { label: c.label, readToken: "", writeToken: "", removeWrite: false };
  expect(editBody(c, blank)).toBeNull();
  expect(editBody(c, { ...blank, label: " Work " })).toEqual({ label: "Work" });
  expect(editBody(c, { ...blank, label: "  " })).toBeNull();
  expect(editBody(c, { ...blank, readToken: " glpat-x \n" })).toEqual({ read_token: "glpat-x" });
  expect(editBody(c, { ...blank, writeToken: "w" })).toEqual({ write_token: "w" });
  expect(editBody(c, { ...blank, writeToken: "w", removeWrite: true })).toEqual({ write_token: null });
});

describe("posting paused", () => {
  const now = new Date("2026-11-30T10:00:30Z");
  test("a paused connection says so, in words, with how to clear it", () => {
    const c = { ...fixtures.connections[0]!, paused_reason: "write-token" };
    expect(connectionFacts(c, now)).toContainEqual({
      text: "Posting paused: posting with the write token failed. Replace the write token, or resume the service.",
      tone: "bad",
    });
    expect(pausedText("write-keychain")).toBe("Posting paused: the write token could not be read from the keyring");
    expect(pausedText("something-new")).toBe("Posting paused: something-new");
    expect(connectionFacts({ ...fixtures.connections[0]!, paused_reason: null }, now).some((f) => f.text.startsWith("Posting paused"))).toBe(false);
  });
});
