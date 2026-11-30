import type { ReactNode } from "react";

/** The highlighter: only for what is being reviewed right now. */
export function Mark({ children }: { children: ReactNode }) {
  return (
    <span className="mx-[-0.06em] rounded-[0.28em_0.5em_0.32em_0.45em] bg-mark px-[0.32em] py-[0.02em] text-mark-ink [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">
      {children}
    </span>
  );
}
