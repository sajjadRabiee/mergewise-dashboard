import type { ReactNode } from "react";

/** A ref, SHA, path or other code identifier. */
export function Ref({ children, faint = false, href }: { children: ReactNode; faint?: boolean; href?: string }) {
  const cls = `font-mono text-[13px] whitespace-nowrap ${faint ? "text-ink-3" : ""}`;
  return href ? (
    <a className={cls} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  ) : (
    <span className={cls}>{children}</span>
  );
}
