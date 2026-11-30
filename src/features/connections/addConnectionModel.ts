import type { ApiError } from "../../api/client";
import type { Connection, ConnectionCreate, HostKind } from "../../api/types";
import { errorText, hostName } from "./connectionsModel";

type HostFields = {
  host: HostKind;
  baseUrl: string;
  label: string;
  /** Advanced: a connection id of the person's choosing; empty lets the service pick one. */
  id: string;
  touched: { baseUrl: boolean; label: boolean };
};
type TokenFields = {
  readToken: string;
  writeToken: string;
  error: string | null;
  /** The error is instructions worth copying (keyring-unavailable names the variables to export). */
  copyable: boolean;
  submitting: boolean;
};

export type AddState =
  | ({ step: "host" } & HostFields)
  | ({ step: "tokens" } & HostFields & TokenFields)
  | { step: "repos"; connection: Connection };

export type AddAction =
  | { type: "setHost"; host: HostKind }
  | { type: "setField"; field: "baseUrl" | "label" | "id" | "readToken" | "writeToken"; value: string }
  | { type: "next" }
  | { type: "back" }
  | { type: "submit" }
  | { type: "created"; connection: Connection }
  | { type: "failed"; error: ApiError };

const DEFAULTS: Record<HostKind, { baseUrl: string; label: string }> = {
  github: { baseUrl: "https://github.com", label: "GitHub" },
  gitlab: { baseUrl: "https://gitlab.com", label: "GitLab" },
};

export function initAdd(): AddState {
  return { step: "host", host: "github", ...DEFAULTS.github, id: "", touched: { baseUrl: false, label: false } };
}

const hostFields = (s: HostFields): HostFields => ({ host: s.host, baseUrl: s.baseUrl, label: s.label, id: s.id, touched: s.touched });

export function addError(e: ApiError, host: string): string {
  return e.code === "read-token-can-write" || e.code === "token-expired" ? errorText(e.code, host) : e.message;
}

export function addReducer(s: AddState, a: AddAction): AddState {
  if (s.step === "repos") return s;
  switch (a.type) {
    case "setHost": {
      const d = DEFAULTS[a.host];
      return {
        ...s,
        host: a.host,
        baseUrl: s.touched.baseUrl ? s.baseUrl : d.baseUrl,
        label: s.touched.label ? s.label : d.label,
      };
    }
    case "setField":
      if (a.field === "baseUrl" || a.field === "label") {
        return { ...s, [a.field]: a.value, touched: { ...s.touched, [a.field]: true } };
      }
      if (a.field === "id") return { ...s, id: a.value };
      return s.step === "tokens" ? { ...s, [a.field]: a.value, error: null } : s;
    case "next":
      return s.step === "host"
        ? { step: "tokens", ...hostFields(s), readToken: "", writeToken: "", error: null, copyable: false, submitting: false }
        : s;
    case "back":
      return s.step === "tokens" ? { step: "host", ...hostFields(s) } : s;
    case "submit":
      return s.step === "tokens" ? { ...s, submitting: true, error: null } : s;
    case "created":
      return { step: "repos", connection: a.connection };
    case "failed":
      return s.step === "tokens"
        ? { ...s, submitting: false, error: addError(a.error, hostName(s.host)), copyable: a.error.code === "keyring-unavailable" }
        : s;
  }
}

export function createBody(s: Extract<AddState, { step: "tokens" }>): ConnectionCreate {
  const body: ConnectionCreate = {
    host_kind: s.host,
    base_url: s.baseUrl.trim(),
    label: s.label.trim(),
    read_token: s.readToken.trim(),
  };
  if (s.writeToken.trim()) body.write_token = s.writeToken.trim();
  if (s.id.trim()) body.id = s.id.trim();
  return body;
}

export function addedNote(c: Connection): string {
  const host = hostName(c.host_kind);
  const who = c.account ? ` as ${c.account}` : "";
  const check =
    c.read_only === false
      ? "The read token can write; replace it with a read-only token."
      : !c.verified
        ? `Read-only not verified: ${host} doesn't report a fine-grained token's permissions.`
        : "Read token is read-only (checked).";
  return `Added ${c.label}${who}. ${check} Nothing is watched yet; pick repos below.`;
}
