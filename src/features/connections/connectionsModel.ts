import type { Connection, ConnectionUpdate, HostKind, TestResult } from "../../api/types";
import { formatWhen } from "../../lib/time";

export const hostName = (kind: HostKind): "GitHub" | "GitLab" => (kind === "github" ? "GitHub" : "GitLab");

export const hostAddress = (baseUrl: string) => baseUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");

/** Plain-language text for an error code from the service or a connection's `last_error`. */
export function errorText(code: string, host: string): string {
  if (code === "token-expired") return `The token expired. ${host} answered 401.`;
  if (code === "read-token-can-write") return "The read token can write. Create a read-only token and paste it again.";
  return `Last check failed: ${code}`;
}

export type FactTone = "ok" | "warn" | "bad" | "plain" | "faint";
export type Fact = { text: string; tone: FactTone };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

export function connectionMeta(c: Connection, _now: Date): string {
  const who = c.account ? `${c.account} on ${hostAddress(c.base_url)}` : hostAddress(c.base_url);
  return `${who}, added ${day(c.created_at)}`;
}

function watching(c: Connection): Fact {
  if (c.scope === "all") return { text: "Watching all repos the token can see", tone: "plain" };
  if (c.repos.length === 0) return { text: "Watching no repos yet", tone: "warn" };
  const shown = c.repos.slice(0, 3).join(", ");
  const more = c.repos.length > 3 ? ` and ${c.repos.length - 3} more` : "";
  return { text: `Watching ${c.repos.length} repo${c.repos.length === 1 ? "" : "s"}: ${shown}${more}`, tone: "plain" };
}

/** What a person needs to know about a connection, in the mockup's words. */
export function connectionFacts(c: Connection, now: Date): Fact[] {
  const host = hostName(c.host_kind);
  const facts: Fact[] = [];
  if (c.read_only === false) facts.push({ text: "The read token can write. Replace it with a read-only token.", tone: "bad" });
  else if (!c.verified) facts.push({ text: `Read-only not verified (${host} can't report it)`, tone: "warn" });
  else if (c.read_only) facts.push({ text: "Read token is read-only (checked)", tone: "ok" });
  facts.push(
    c.has_write_token
      ? { text: "Posts comments", tone: "ok" }
      : { text: "Review only: no write token, posts nothing", tone: "plain" },
  );
  facts.push(watching(c));
  if (c.paused_reason) {
    facts.push({ text: `${pausedText(c.paused_reason)}. Replace the write token, or resume the service.`, tone: "bad" });
  }
  if (c.last_error) facts.push({ text: errorText(c.last_error, host), tone: "bad" });
  else if (c.last_ok_at) facts.push({ text: `Last checked ${formatWhen(c.last_ok_at, now)}`, tone: "faint" });
  return facts;
}

export function testSummary(r: TestResult, host: string): { tone: "ok" | "bad"; text: string } {
  if (r.ok) return { tone: "ok", text: r.account ? `Works. Signed in as ${r.account}.` : "Works." };
  return { tone: "bad", text: errorText(r.error ?? "host-error", host) };
}

export type EditForm = { label: string; readToken: string; writeToken: string; removeWrite: boolean };

/** The PATCH body for an edit: only changed fields; empty token fields mean "keep". */
export function editBody(c: Connection, f: EditForm): ConnectionUpdate | null {
  const body: ConnectionUpdate = {};
  const label = f.label.trim();
  if (label && label !== c.label) body.label = label;
  if (f.readToken.trim()) body.read_token = f.readToken.trim();
  if (f.removeWrite) body.write_token = null;
  else if (f.writeToken.trim()) body.write_token = f.writeToken.trim();
  return Object.keys(body).length ? body : null;
}

const PAUSED: Record<string, string> = {
  "write-token": "posting with the write token failed",
  "write-keychain": "the write token could not be read from the keyring",
};

/** Why a connection posts nothing for now (Connection.paused_reason), in words. */
export function pausedText(code: string): string {
  return `Posting paused: ${PAUSED[code] ?? code}`;
}
