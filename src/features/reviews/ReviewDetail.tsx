import { useEffect, useId, useRef, useState } from "react";
import { LoadError } from "../../app/LoadError";
import { Button } from "../../ui/Button";
import { HostBadge } from "../../ui/HostBadge";
import { Note } from "../../ui/Note";
import { Panel } from "../../ui/Panel";
import { Ref } from "../../ui/Ref";
import { toneVar } from "../../ui/tone";
import { ReviewBadge } from "../../ui/Verdict";
import { approveErrorView, detailModel, undoErrorText, undoResultText, type DetailContext } from "./reviewsModel";
import { useQueueActions } from "../queue/useQueue";
import { Verdict } from "../../ui/Verdict";
import { useReview, useReviewActions, useReviewLog } from "./useReviews";

export function ReviewDetailPanel({ id, now, timeoutS, ctx }: { id: number; now: Date; timeoutS: number; ctx?: DetailContext }) {
  const q = useReview(id);
  if (q.isPending) return <Panel className="p-6 text-ink-2">Loading review {id}</Panel>;
  if (q.isError)
    return (
      <Panel className="p-6">
        <LoadError error={q.error} />
      </Panel>
    );
  return <Detail key={id} m={detailModel(q.data, now, timeoutS, ctx)} />;
}

function Detail({ m }: { m: ReturnType<typeof detailModel> }) {
  const a = useReviewActions(m.id);
  const [confirmUndo, setConfirmUndo] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const err = a.retry.error ?? (a.undo.error ? new Error(undoErrorText(a.undo.error)) : null);
  return (
    <Panel as="article" aria-labelledby="rd-h" className="grid gap-[22px] px-6 py-[22px] max-[760px]:px-4 [&>*]:min-w-0">
      <div className="grid gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <ReviewBadge value={m.badge} />
          <span className="text-[13px] text-ink-3">{m.kind}</span>
        </div>
        <h2 id="rd-h" className="text-[22px] font-[720] leading-[1.2] tracking-[-0.025em]">
          {m.title}
        </h2>
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] text-ink-2">
          {m.facts.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {m.actions.retry && (
            <Button size="sm" onClick={() => a.retry.mutate()} disabled={a.retry.isPending || a.retry.isSuccess}>
              {a.retry.isSuccess ? "Retry queued" : "Retry"}
            </Button>
          )}
          {m.actions.undo && !a.undo.isSuccess && (
            <Button
              size="sm"
              onClick={() => setConfirmUndo(true)}
              disabled={m.actions.undo.disabled || a.undo.isPending}
              title={m.actions.undo.why ?? undefined}
            >
              Undo review
            </Button>
          )}
          <Button size="sm" variant="quiet" onClick={() => setLogOpen(true)}>
            Full log
          </Button>
        </div>
        {m.actions.undo?.why && <p className="text-[13px] text-ink-3">{m.actions.undo.why}</p>}
        {a.undo.data && (
          <Note tone="green" role="status">
            Undone. {undoResultText(a.undo.data)}
          </Note>
        )}
        <ConfirmDialog
          open={confirmUndo}
          title={`Undo review ${m.id}`}
          text={m.undoConfirm}
          confirm="Undo review"
          onConfirm={() => {
            setConfirmUndo(false);
            a.undo.mutate();
          }}
          onClose={() => setConfirmUndo(false)}
        />
        {err && (
          <Note tone="red" role="alert">
            {err.message}
          </Note>
        )}
      </div>

      {m.problem && (
        <Note tone="red" role="alert">
          {m.problem}
        </Note>
      )}

      <div>
        <h3 className="mb-2.5 text-[14.5px] font-bold">
          Reviewed <span className="text-[13px] font-medium text-ink-3">at these heads</span>
        </h3>
        <div className="rounded-control shadow-[inset_0_0_0_1px_var(--rule)]">
          {m.members.map((mem) => (
            <Member key={mem.ref} mem={mem} approve={a.approve} />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2.5 text-[14.5px] font-bold">
          Comments{" "}
          <span className="text-[13px] font-medium text-ink-3">
            {m.comments.length === 0 ? "none" : `${m.comments.length}, ${m.answered} with a reply or outcome`}
          </span>
        </h3>
        {m.comments.map((c, i) => (
          <div
            key={c.id}
            className={`grid grid-cols-[4px_minmax(0,1fr)] gap-x-3.5 ${i ? "border-t border-rule py-3" : "pb-3"}`}
            style={{ "--sev": toneVar(c.sev.tone) } as React.CSSProperties}
          >
            <div className="rounded-sm bg-[var(--sev)]" />
            <div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2">
                <span className="font-semibold text-[var(--sev)]">{c.sev.label}</span>
                <span className="font-mono">{c.where}</span>
                {m.members.length > 1 && <Ref>{c.display}</Ref>}
                {c.meta.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
              <p className="my-1.5 max-w-[72ch] whitespace-pre-wrap">{c.body}</p>
              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[13px] text-ink-2">
                <span className="font-semibold" style={{ color: c.outcome.tone === "grey" ? undefined : toneVar(c.outcome.tone) }}>
                  {c.outcome.label}
                  {c.outcome.at && ` ${c.outcome.at}`}
                </span>
                {c.rule && (
                  <span>
                    Rule <code>{c.rule}</code>
                  </span>
                )}
                {c.webUrl && (
                  <a href={c.webUrl} target="_blank" rel="noreferrer">
                    View on {c.hostName ?? "the host"}
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div>
        <h3 className="mb-2.5 text-[14.5px] font-bold">
          Log <span className="text-[13px] font-medium text-ink-3">last lines</span>
        </h3>
        <pre className="m-0 overflow-x-auto rounded-control bg-sunk px-3.5 py-3 font-mono text-[12.5px] leading-[1.7] text-ink-2">
          {m.logTail || "No log yet."}
        </pre>
      </div>
      <LogDialog id={m.id} open={logOpen} onClose={() => setLogOpen(false)} />
    </Panel>
  );
}

function Member({
  mem,
  approve,
}: {
  mem: ReturnType<typeof detailModel>["members"][number];
  approve: ReturnType<typeof useReviewActions>["approve"];
}) {
  const mine = approve.variables === mem.ref;
  const [confirming, setConfirming] = useState(false);
  const { reviewNow } = useQueueActions();
  const asked = reviewNow.variables?.ref === mem.ref;
  const approveError = mine && approve.error ? approveErrorView(approve.error) : null;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t border-rule px-3.5 py-2.5 first:border-t-0">
      <div className="min-w-0">
        <div className="font-[550]">{mem.title ?? mem.display}</div>
        <div className="mt-px flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
          <HostBadge kind={mem.hostKind} />
          <Ref>{mem.display}</Ref>
          <span className="whitespace-nowrap">
            at <Ref>{mem.head}</Ref>
          </span>
        </div>
        {mem.newChanges && (
          <div className="mt-1.5">
            <Verdict badge={{ label: "New changes since last review", tone: "blue" }} />
          </div>
        )}
        {asked && reviewNow.error && (
          <div className="mt-1 text-[13px] text-st-red" role="alert">
            {reviewNow.error.message}
          </div>
        )}
        {mine && approveError && (
          <div className="mt-1 text-[13px] text-st-red" role="alert">
            {approveError.text}
          </div>
        )}
      </div>
      <div className="flex flex-wrap justify-end gap-1.5">
      {(mem.newChanges || approveError?.offerReviewChanges) && (
        <Button
          size="sm"
          variant="primary"
          onClick={() => reviewNow.mutate({ ref: mem.ref, scope: "changes" })}
          disabled={asked && (reviewNow.isPending || reviewNow.isSuccess)}
        >
          {asked && reviewNow.isSuccess ? "Review changes asked" : "Review changes"}
        </Button>
      )}
      <Button
        size="sm"
        onClick={() => setConfirming(true)}
        disabled={mem.approve.disabled || (mine && (approve.isPending || approve.isSuccess))}
        title={mem.approve.why ?? undefined}
      >
        {mine && approve.isSuccess ? "Approved" : mem.approve.label}
      </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title={`Approve ${mem.display}`}
        text={mem.approve.confirm}
        confirm="Approve"
        onConfirm={() => {
          setConfirming(false);
          approve.mutate(mem.ref);
        }}
        onClose={() => setConfirming(false)}
      />
    </div>
  );
}

function LogDialog({ id, open, onClose }: { id: number; open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const log = useReviewLog(id, open);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={`Log of review ${id}`}
      className="m-auto w-[min(900px,calc(100vw-32px))] rounded-panel border-0 bg-surface p-0 text-ink shadow-[0_0_0_1px_var(--rule)] backdrop:bg-black/30"
    >
      <div className="flex items-center justify-between border-b border-rule px-5 py-3">
        <h2 className="text-[16px] font-bold">Review {id} log</h2>
        <Button size="sm" onClick={onClose}>
          Close
        </Button>
      </div>
      <pre className="m-0 max-h-[70vh] overflow-auto px-5 py-4 font-mono text-[12.5px] leading-[1.7] text-ink-2">
        {log.isPending ? "Loading" : log.isError ? log.error.message : String(log.data ?? "")}
      </pre>
    </dialog>
  );
}

function ConfirmDialog({
  open,
  title,
  text,
  confirm,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  confirm: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={headingId}
      className="m-auto w-[min(480px,calc(100vw-32px))] rounded-panel border-0 bg-surface p-5 text-ink shadow-[0_0_0_1px_var(--rule)] backdrop:bg-black/30"
    >
      <h2 id={headingId} className="text-[17px] font-bold">
        {title}
      </h2>
      <p className="mt-2 text-ink-2">{text}</p>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="quiet" onClick={onClose} autoFocus>
          Keep it
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirm}
        </Button>
      </div>
    </dialog>
  );
}
