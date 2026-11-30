import { LoadError } from "../../app/LoadError";
import { useServiceActions, useServiceState } from "../../app/useService";
import { hrefFor } from "../../lib/route";
import { formatDuration } from "../../lib/time";
import { useNow } from "../../lib/useNow";
import { Button } from "../../ui/Button";
import { HostBadge } from "../../ui/HostBadge";
import { Mark } from "../../ui/Mark";
import { PageHead, Panel, PanelHead } from "../../ui/Panel";
import { Ref } from "../../ui/Ref";
import { Status } from "../../ui/Status";
import { ReviewBadge } from "../../ui/Verdict";
import { connectionMini, latestReviews, nowPanel, rail, runLine, todayCounts } from "./overviewModel";
import { SettleRail } from "./SettleRail";

export function OverviewView() {
  const { data: state, error } = useServiceState();
  const now = useNow();
  const { resume } = useServiceActions();
  if (!state) {
    return (
      <section aria-labelledby="h-overview">
        <PageHead title="Overview" intro={error ? undefined : "Loading"} />
        {error && <LoadError error={error} />}
      </section>
    );
  }

  const p = nowPanel(state, now);
  const counts = todayCounts(state);
  const n = state.connections.length;
  return (
    <section aria-labelledby="h-overview">
      <PageHead
        title="Overview"
        intro={`Reviews the merge and pull requests you are asked to review, on ${n} connection${n === 1 ? "" : "s"}.`}
      />

      {error && (
        <div className="mb-[18px]">
          <LoadError error={error} />
        </div>
      )}
      <Panel>
        <div className="grid gap-4 px-6 pt-[22px] pb-5 max-[760px]:px-4">
          {p.kind === "running" && (
            <>
              <p className="max-w-[30ch] text-[clamp(22px,2.6vw,30px)] font-bold leading-[1.25] tracking-[-0.028em]">
                Reviewing <Mark>{p.title}</Mark>
                {p.extra > 0 && ` with ${p.extra} linked change${p.extra === 1 ? "" : "s"}`}
              </p>
              <div className="flex flex-wrap gap-x-[22px] gap-y-1.5 text-sm text-ink-2">
                <span>
                  {p.refs.map((r, i) => (
                    <span key={r}>
                      {i > 0 && (i === p.refs.length - 1 ? " and " : ", ")}
                      <Ref>{r}</Ref>
                    </span>
                  ))}
                </span>
                <span>
                  Review <b className="font-semibold text-ink">{p.reviewId}</b>, started{" "}
                  <b className="font-semibold text-ink">{p.started}</b>
                  {p.session && `, ${p.session}`}
                </span>
                <a href={hrefFor({ view: "reviews", reviewId: p.reviewId })}>Open review</a>
              </div>
              <div className="grid max-w-[560px] gap-1.5">
                <div
                  className="h-2.5 overflow-hidden rounded-[5px] bg-sunk"
                  role="progressbar"
                  aria-label="Time used of the review time limit"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(p.pct)}
                >
                  <i className="block h-full rounded-[5px] bg-mark" style={{ width: `${p.pct}%` }} />
                </div>
                <div className="flex justify-between text-[13px] text-ink-2 tabular-nums">
                  <span>{p.elapsed} so far</span>
                  <span>Stalls after {p.limit}</span>
                </div>
              </div>
            </>
          )}
          {p.kind === "paused" && (
            <>
              <p className="text-[clamp(22px,2.6vw,30px)] font-bold tracking-[-0.028em]">
                Paused{p.reason ? `: ${p.reason}` : ""}
              </p>
              <p className="text-sm text-ink-2">No new checks. Change requests keep collecting in the queue.</p>
              <div>
                <Button variant="primary" onClick={() => resume.mutate()} disabled={resume.isPending}>
                  Resume
                </Button>
              </div>
            </>
          )}
          {p.kind === "idle" && (
            <>
              <p className="text-[clamp(22px,2.6vw,30px)] font-bold tracking-[-0.028em]">Nothing is being reviewed</p>
              <p className="text-sm text-ink-2">
                {state.queue.length === 0
                  ? `Nothing waiting. mergewise checks again${p.next ? ` at ${p.next}` : " soon"}.`
                  : `${state.queue.length} in the queue. Next check${p.next ? ` at ${p.next}` : " soon"}.`}
              </p>
            </>
          )}
        </div>
      </Panel>

      <Panel className="mt-[18px]">
        <PanelHead title={`Next ${formatDuration(1200)}`}>
          <a href="#queue">Queue</a>
        </PanelHead>
        <SettleRail rail={rail(state, now)} settleText={formatDuration(state.service.settings.settle_s)} />
      </Panel>

      <div className="mt-[18px] grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-[18px] max-[980px]:grid-cols-[minmax(0,1fr)]">
        <Panel>
          <PanelHead title="Latest reviews">
            <a href="#reviews">All reviews</a>
          </PanelHead>
          {state.reviews.length === 0 && <p className="px-[18px] pb-4 text-sm text-ink-2">No reviews yet.</p>}
          <ul className="m-0 list-none p-0">
            {latestReviews(state, now).map((r) => (
              <li key={r.id} className="border-t border-rule">
                <a
                  href={hrefFor({ view: "reviews", reviewId: r.id })}
                  className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-[18px] py-[11px] no-underline hover:bg-sunk max-[760px]:grid-cols-[minmax(0,1fr)_auto]"
                >
                  <div className="min-w-0">
                    <div className="truncate font-[550]">{r.title}</div>
                    <div className="mt-px flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
                      <Ref>{r.sub}</Ref> {r.comments}
                    </div>
                  </div>
                  <ReviewBadge value={r.badge} />
                  <span className="text-right text-ink-3 tabular-nums max-[760px]:hidden">{r.when}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-4 border-t border-rule max-[760px]:grid-cols-2">
            {[
              [counts.queue, counts.queueLabel],
              [counts.reviewed, "reviewed today"],
              [counts.comments, "comments posted today"],
              [counts.failed, "failed today"],
            ].map(([v, l], i) => (
              <div
                key={l}
                className={`px-[18px] py-3.5 ${i > 0 ? "border-l border-rule" : ""} max-[760px]:[&:nth-child(3)]:border-l-0 max-[760px]:[&:nth-child(n+3)]:border-t`}
              >
                <b className="block text-2xl font-bold tracking-[-0.03em] tabular-nums">{v}</b>
                <span className="text-[13px] text-ink-2">{l}</span>
              </div>
            ))}
          </div>
        </Panel>

        <div className="grid content-start gap-[18px]">
          <Panel>
            <PanelHead title="Connections">
              <a href="#connections">Manage</a>
            </PanelHead>
            {state.connections.length === 0 && (
              <p className="px-[18px] pb-4 text-sm text-ink-2">
                No connections yet. <a href={hrefFor({ view: "connections", add: true })}>Add one</a> to start reviewing.
              </p>
            )}
            {state.connections.map((c) => {
              const m = connectionMini(c, now);
              return (
                <div key={m.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 border-t border-rule px-[18px] py-[11px]">
                  <HostBadge kind={m.hostKind} />
                  <div className="min-w-0">
                    <div className="font-semibold">{m.label}</div>
                    <div className="text-[13px] text-ink-2">{m.sub}</div>
                  </div>
                  <Status badge={m.ok ? { label: "OK", tone: "green" } : { label: "Error", tone: "red" }} />
                </div>
              );
            })}
          </Panel>
          <Panel>
            <PanelHead title="Service runs" />
            <div className="text-[13.5px]">
              {state.runs.map((r) => {
                const l = runLine(r);
                return (
                  <div key={l.id} className="grid grid-cols-[56px_minmax(0,1fr)_auto] gap-2.5 border-t border-rule px-[18px] py-2">
                    <span className="text-ink-3 tabular-nums">{l.at}</span>
                    <span className={l.failed ? "text-st-red" : ""}>{l.text}</span>
                    <span className="text-ink-3 tabular-nums">{l.took}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      </div>
    </section>
  );
}
