import type { HostKind } from "../api/types";

export function HostBadge({ kind, size = "sm" }: { kind: HostKind; size?: "sm" | "md" }) {
  const dims = size === "md" ? "size-[26px] rounded-[6px] text-[13px]" : "size-[18px] rounded-[4px] text-[10.5px]";
  return (
    <span
      title={kind === "github" ? "GitHub" : "GitLab"}
      className={`inline-grid flex-none place-items-center font-extrabold text-paper ${dims} ${kind === "github" ? "bg-ink" : "bg-ink-2"}`}
    >
      {kind === "github" ? "GH" : "GL"}
    </span>
  );
}
