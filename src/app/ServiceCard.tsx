import type { StreamStatus } from "../api/sse";
import type { State } from "../api/types";
import { useNow } from "../lib/useNow";
import { Button } from "../ui/Button";
import { Status } from "../ui/Status";
import { useApi } from "../api/ApiProvider";
import { connectionBanner, liveBadge, serviceCard } from "./shellModel";
import { useServiceActions } from "./useService";

export function ServiceCard({ state, live, error }: { state: State | undefined; live: StreamStatus; error?: unknown }) {
  const now = useNow();
  const { checkNow, pause, resume } = useServiceActions();
  const { auth } = useApi();
  const failed = checkNow.error ?? pause.error ?? resume.error;
  if (!state) {
    return (
      <div className="mt-auto rounded-panel bg-surface px-3 py-3.5 text-[13px] shadow-[inset_0_0_0_1px_var(--rule)] max-[760px]:m-0 max-[760px]:ml-auto max-[760px]:px-2.5 max-[760px]:py-1.5">
        {error ? <span className="font-semibold text-st-red">Status unavailable</span> : <span className="text-ink-3">Loading</span>}
      </div>
    );
  }
  const card = serviceCard(state, now);
  const stream = liveBadge(live);
  const paused = card.mode === "paused";
  return (
    <div
      aria-live="polite"
      className="mt-auto flex flex-col gap-2.5 rounded-panel bg-surface px-3 py-3.5 shadow-[inset_0_0_0_1px_var(--rule)] max-[760px]:m-0 max-[760px]:ml-auto max-[760px]:flex-row max-[760px]:items-center max-[760px]:px-2.5 max-[760px]:py-1.5"
    >
      <Status badge={paused ? { label: "Paused", tone: "orange", hollow: true } : { label: "Watching", tone: "mark" }} />
      <div className="text-[13px] text-ink-2 max-[760px]:hidden">{card.sub}</div>
      <div title={stream.title} className="max-[760px]:hidden">
        <Status badge={stream.badge} className="!text-xs !font-medium" />
        <span className="sr-only"> {stream.title}</span>
      </div>
      <div className="flex gap-1.5 max-[760px]:hidden">
        {paused ? (
          <Button size="sm" onClick={() => resume.mutate()} disabled={resume.isPending}>
            Resume
          </Button>
        ) : (
          <>
            <Button size="sm" onClick={() => checkNow.mutate()} disabled={checkNow.isPending}>
              {checkNow.isPending ? "Checking" : "Check now"}
            </Button>
            <Button size="sm" variant="quiet" onClick={() => pause.mutate(undefined)} disabled={pause.isPending}>
              Pause
            </Button>
          </>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-xs text-st-red max-[760px]:hidden">
          {connectionBanner(failed, auth.baseUrl)}
        </p>
      )}
    </div>
  );
}
