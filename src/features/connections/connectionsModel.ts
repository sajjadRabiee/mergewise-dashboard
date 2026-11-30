import type { HostKind } from "../../api/types";

export const hostName = (kind: HostKind): "GitHub" | "GitLab" => (kind === "github" ? "GitHub" : "GitLab");

export const hostAddress = (baseUrl: string) => baseUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");

/** Plain-language text for an error code from the service or a connection's `last_error`. */
export function errorText(code: string, host: string): string {
  if (code === "token-expired") return `The token expired. ${host} answered 401.`;
  if (code === "read-token-can-write") return "The read token can write. Create a read-only token and paste it again.";
  return `Last check failed: ${code}`;
}
