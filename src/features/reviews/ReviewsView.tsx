import { LoadError } from "../../app/LoadError";
import { useServiceState } from "../../app/useService";
import { hrefFor } from "../../lib/route";
import { useHashRoute } from "../../lib/useHashRoute";
import { useNow } from "../../lib/useNow";
import { Button } from "../../ui/Button";
import { PageHead, Panel } from "../../ui/Panel";
import { Ref } from "../../ui/Ref";
import { ReviewBadge } from "../../ui/Verdict";
import { ReviewDetailPanel } from "./ReviewDetail";
import { latestReviewIds, listItem } from "./reviewsModel";
import { useReviewList } from "./useReviews";

export function ReviewsView() {
  const route = useHashRoute();
  const now = useNow();
  const list = useReviewList();
  const state = useServiceState().data;
  const timeout = state?.service.settings.review_timeout_s ?? 1800;
  const rows = list.data?.pages.flat() ?? [];
  const ctx = { queue: state?.queue ?? [], latestIds: latestReviewIds([...rows, ...(state?.reviews ?? [])]) };
  const selected = route.reviewId ?? rows[0]?.id;

  return (
    <section aria-labelledby="h-reviews">
      <PageHead title="Reviews" intro="Every review, newest first. Open one to see what it posted and what the author did with it." />
      {list.isError && (
        <div className="mb-[18px]">
          <LoadError error={list.error} />
        </div>
      )}
      {list.isPending ? (
        <p className="text-ink-2">Loading</p>
      ) : list.isError && rows.length === 0 ? null : rows.length === 0 ? (
        <Panel className="px-[18px] py-6 text-ink-2">No reviews yet. They appear here once a change request settles.</Panel>
      ) : (
        <div className="grid grid-cols-[minmax(280px,380px)_minmax(0,1fr)] items-start gap-[18px] max-[980px]:grid-cols-[minmax(0,1fr)]">
          <Panel className="overflow-hidden">
            <ul className="m-0 list-none p-0" aria-label="Reviews">
              {rows.map((r) => {
                const i = listItem(r, now, timeout);
                return (
                  <li key={i.id} className="border-t border-rule first:border-t-0">
                    <a
                      href={hrefFor({ view: "reviews", reviewId: i.id })}
                      aria-current={i.id === selected ? "true" : undefined}
                      className="grid gap-1 px-4 py-3 no-underline hover:bg-sunk aria-[current=true]:bg-sunk aria-[current=true]:shadow-[inset_3px_0_0_var(--ink)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <Ref>{i.lead}</Ref>
                          {i.more > 0 && <span className="text-[12.5px] text-ink-3">+{i.more}</span>}
                        </div>
                        <ReviewBadge value={i.badge} />
                      </div>
                      <div className="truncate text-[13.5px] text-ink-2">{i.title}</div>
                      <div className="text-[12.5px] text-ink-3">{i.when}</div>
                    </a>
                  </li>
                );
              })}
            </ul>
            {list.hasNextPage && (
              <div className="border-t border-rule px-4 py-2.5">
                <Button size="sm" variant="quiet" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>
                  Load older reviews
                </Button>
              </div>
            )}
          </Panel>
          {selected !== undefined && <ReviewDetailPanel id={selected} now={now} timeoutS={timeout} ctx={ctx} />}
        </div>
      )}
    </section>
  );
}
