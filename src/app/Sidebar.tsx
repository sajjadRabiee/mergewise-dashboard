import type { StreamStatus } from "../api/sse";
import type { State } from "../api/types";
import { hrefFor, type View } from "../lib/route";
import { navCounts } from "./shellModel";
import { DevOriginNotice } from "./DevOriginNotice";
import { ServiceCard } from "./ServiceCard";

const LABELS: Record<View, string> = {
  overview: "Overview",
  queue: "Queue",
  reviews: "Reviews",
  connections: "Connections",
  lessons: "Lessons",
  settings: "Settings",
};

export function Sidebar({ view, state, live, error }: { view: View; state: State | undefined; live: StreamStatus; error?: unknown }) {
  const c = state ? navCounts(state) : null;
  const count: Partial<Record<View, string>> = c
    ? {
        queue: c.queue ? String(c.queue) : "",
        reviews: c.reviewsRunning ? `${c.reviewsRunning} running` : "",
        connections: c.connectionErrors ? `${c.connectionErrors} failing` : String(c.connections),
      }
    : {};
  return (
    <aside
      aria-label="Main"
      className="sticky top-0 flex h-screen flex-col gap-[22px] border-r border-rule px-4 pt-[22px] pb-[18px] max-[760px]:static max-[760px]:h-auto max-[760px]:flex-row max-[760px]:flex-wrap max-[760px]:items-center max-[760px]:gap-2.5 max-[760px]:border-r-0 max-[760px]:border-b max-[760px]:px-4 max-[760px]:py-3"
    >
      <a href="#overview" className="pl-2 text-[21px] font-extrabold tracking-[-0.035em] no-underline">
        merge<span className="font-medium text-ink-3">wise</span>
      </a>
      <nav aria-label="Views" className="flex flex-col gap-0.5 max-[760px]:order-3 max-[760px]:w-full max-[760px]:flex-row max-[760px]:overflow-x-auto">
        {(Object.keys(LABELS) as View[]).map((v) => (
          <a
            key={v}
            href={hrefFor({ view: v })}
            aria-current={v === view ? "page" : undefined}
            className="flex flex-none items-center justify-between gap-2 rounded-control px-2.5 py-[7px] font-medium text-ink-2 no-underline hover:bg-sunk hover:text-ink aria-[current=page]:bg-surface aria-[current=page]:font-[650] aria-[current=page]:text-ink aria-[current=page]:shadow-[inset_0_0_0_1px_var(--rule)]"
          >
            {LABELS[v]}
            {count[v] && (
              <span className={`text-[12.5px] font-medium ${v === "connections" && c?.connectionErrors ? "text-st-red" : "text-ink-3"}`}>
                {count[v]}
              </span>
            )}
          </a>
        ))}
      </nav>
      <ServiceCard state={state} live={live} error={error} />
      <div className="max-[760px]:hidden">
        <DevOriginNotice />
      </div>
      <div className="pl-2 text-xs text-ink-3 max-[760px]:hidden">
        Press <kbd className="kbd">?</kbd> for shortcuts
      </div>
    </aside>
  );
}
