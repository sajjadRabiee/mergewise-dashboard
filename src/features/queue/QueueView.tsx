import { useState } from "react";
import { LoadError } from "../../app/LoadError";
import { useServiceActions, useServiceState } from "../../app/useService";
import { hrefFor } from "../../lib/route";
import { formatClock, formatDuration } from "../../lib/time";
import { useNow } from "../../lib/useNow";
import { Button, LinkButton } from "../../ui/Button";
import { HostBadge } from "../../ui/HostBadge";
import { PageHead, Panel } from "../../ui/Panel";
import { Ref } from "../../ui/Ref";
import { Segmented } from "../../ui/Segmented";
import { MoreMenu } from "../../ui/MoreMenu";
import { Status } from "../../ui/Status";
import { Verdict } from "../../ui/Verdict";
import { FILTERS, queueRows, type QueueFilter, type QueueRow } from "./queueModel";
import { useQueueActions } from "./useQueue";

export function QueueView() {
  const { data: state, error } = useServiceState();
  const now = useNow();
  const [filter, setFilter] = useState<QueueFilter>("all");
  const { checkNow } = useServiceActions();
  const settle = state ? formatDuration(state.service.settings.settle_s) : "";
  return (
    <section aria-labelledby="h-queue">
      <PageHead
        title="Queue"
        intro={`Open change requests where you are a requested reviewer. Each one waits ${settle || "a while"} after its newest push, then is reviewed at the next check.`}
      >
        <Button onClick={() => checkNow.mutate()} disabled={checkNow.isPending || state?.service.paused}>
          Check now
        </Button>
      </PageHead>
      {(error || checkNow.error) && (
        <div className="mb-[18px] grid gap-2">
          {error && <LoadError error={error} />}
          {checkNow.error && <LoadError error={checkNow.error} />}
        </div>
      )}
      {state ? (
        <QueueTable state={state} now={now} filter={filter} setFilter={setFilter} />
      ) : (
        !error && <p className="text-ink-2">Loading</p>
      )}
    </section>
  );
}

function QueueTable({
  state,
  now,
  filter,
  setFilter,
}: {
  state: NonNullable<ReturnType<typeof useServiceState>["data"]>;
  now: Date;
  filter: QueueFilter;
  setFilter: (f: QueueFilter) => void;
}) {
  const { rows, counts } = queueRows(state.queue, state.reviews, now, filter, state.service.next_tick_at);
  const actions = useQueueActions();
  const next = state.service.next_tick_at ? formatClock(state.service.next_tick_at) : null;
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-[18px] py-3">
        <Segmented
          label="Filter by status"
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => ({ value: f.value, label: `${f.label} ${counts[f.value]}` }))}
        />
        <span className="text-[13px] text-ink-3">Linked changes are reviewed together and marked with a bar.</span>
      </div>
      {rows.length === 0 ? (
        <p className="border-t border-rule px-[18px] py-6 text-ink-2">
          {state.queue.length === 0
            ? `Nothing to review. mergewise checks again${next ? ` at ${next}` : " soon"}.`
            : "Nothing matches this filter."}
        </p>
      ) : (
        <table className="w-full border-collapse">
          <thead className="max-[760px]:hidden">
            <tr className="text-left text-[13px] text-ink-3">
              <th className="px-3 pb-2 pl-[18px] font-semibold">Change request</th>
              <th className="px-3 pb-2 font-semibold">Status</th>
              <th className="px-3 pb-2 font-semibold">Settles</th>
              <th className="px-3 pb-2 font-semibold">Head</th>
              <th className="px-3 pb-2 pr-[18px]">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Row key={r.ref} row={r} actions={actions} />
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

const cell = "border-t border-rule px-3 py-[11px] align-middle max-[760px]:border-0 max-[760px]:p-0";

function Row({ row: r, actions }: { row: QueueRow; actions: ReturnType<typeof useQueueActions> }) {
  const mine = actions.reviewNow.variables?.ref === r.ref;
  const err =
    (mine && actions.reviewNow.error) ||
    (r.action.kind === "retry" && actions.retry.variables === r.action.reviewId && actions.retry.error);
  const asked = mine && actions.reviewNow.isSuccess;
  const busy = mine && actions.reviewNow.isPending;
  return (
    <tr
      className={`max-[760px]:flex max-[760px]:flex-wrap max-[760px]:items-center max-[760px]:gap-x-3 max-[760px]:gap-y-2 max-[760px]:border-t max-[760px]:border-rule max-[760px]:px-4 max-[760px]:py-3 ${r.set ? "shadow-[inset_3px_0_0_var(--st-slate)]" : ""}`}
    >
      <td className={`${cell} pl-[18px] max-[760px]:basis-full`}>
        <div className="min-w-0">
          <div className="font-[550]">
            <a href={r.webUrl} target="_blank" rel="noreferrer" className="no-underline hover:underline">
              {r.title}
            </a>
            {r.draft && <span className="ml-2 text-[13px] text-ink-3">Draft</span>}
          </div>
          <div className="mt-px flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
            <HostBadge kind={r.hostKind} />
            <Ref>{r.display}</Ref>
            <span>{r.author}</span>
            {r.newChanges && <Verdict badge={{ label: "New changes since last review", tone: "blue" }} />}
            {r.linkedTo.length > 0 && (
              <span>
                linked to <Ref>{r.linkedTo.join(", ")}</Ref>
              </span>
            )}
          </div>
          {err && <div className="mt-1 text-[13px] text-st-red" role="alert">{(err as Error).message}</div>}
        </div>
      </td>
      <td className={cell}>
        <Status badge={asked ? { label: "Review now asked", tone: "blue" } : r.badge} />
        {r.settle.text && <span className="ml-2 text-[12.5px] text-ink-3 min-[761px]:hidden">{r.settle.text}</span>}
        {r.settle.note && <span className="ml-2 text-[12.5px] text-ink-2 min-[761px]:hidden">{r.settle.note}</span>}
      </td>
      <td className={`${cell} max-[760px]:hidden`}>
        {r.settle.pct !== null && r.badge.label === "Settling" ? (
          <div className="grid min-w-[130px] gap-1">
            <div className="h-1.5 overflow-hidden rounded-[3px] bg-sunk">
              <i className="block h-full bg-st-slate" style={{ width: `${r.settle.pct}%` }} />
            </div>
            <small className="text-[12.5px] text-ink-2">{r.settle.text}</small>
          </div>
        ) : (
          <span className="text-ink-3">{r.settle.text}</span>
        )}
        {r.settle.note && <small className="mt-0.5 block text-[12.5px] text-ink-2">{r.settle.note}</small>}
      </td>
      <td className={`${cell} max-[760px]:hidden`}>
        <Ref faint>{r.head}</Ref>
      </td>
      <td className={`${cell} pr-[18px] text-right max-[760px]:ml-auto`}>
        {r.action.kind === "open-review" && (
          <LinkButton size="sm" variant="quiet" href={hrefFor({ view: "reviews", reviewId: r.action.reviewId })}>
            Open review
          </LinkButton>
        )}
        {r.action.kind === "retry" && (
          <Button size="sm" onClick={() => r.action.kind === "retry" && actions.retry.mutate(r.action.reviewId)} disabled={actions.retry.isPending}>
            Retry
          </Button>
        )}
        <div className="inline-flex items-center gap-1">
          {r.action.kind === "review-changes" && (
            <Button size="sm" variant="primary" onClick={() => actions.reviewNow.mutate({ ref: r.ref, scope: "changes" })} disabled={asked || busy}>
              Review changes
            </Button>
          )}
          {r.action.kind === "review-now" && (
            <Button
              size="sm"
              onClick={() => actions.reviewNow.mutate({ ref: r.ref, scope: "full" })}
              disabled={r.action.disabled || asked || busy}
            >
              {r.action.label}
            </Button>
          )}
          {r.more && (
            <MoreMenu
              label={`More actions for ${r.display}`}
              items={[{ label: r.more.label, disabled: asked || busy, onSelect: () => actions.reviewNow.mutate({ ref: r.ref, scope: "full" }) }]}
            />
          )}
        </div>
      </td>
    </tr>
  );
}
