import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "../../api/ApiProvider";
import { call } from "../../api/client";
import { keys } from "../../api/keys";
import { nextBefore, PAGE_SIZE } from "./reviewsModel";

export function useReviewList() {
  const { api } = useApi();
  return useInfiniteQuery({
    queryKey: keys.reviews,
    initialPageParam: null as number | null,
    queryFn: ({ pageParam }) =>
      call(api.GET("/reviews", { params: { query: { limit: PAGE_SIZE, ...(pageParam !== null ? { before: pageParam } : {}) } } })),
    getNextPageParam: (_last, pages) => nextBefore(pages),
  });
}

export function useReview(id: number | undefined) {
  const { api } = useApi();
  return useQuery({
    queryKey: keys.review(id ?? -1),
    enabled: id !== undefined,
    queryFn: () => call(api.GET("/reviews/{id}", { params: { path: { id: id! } } })),
  });
}

export function useReviewLog(id: number, enabled: boolean) {
  const { api } = useApi();
  return useQuery({
    queryKey: keys.reviewLog(id),
    enabled,
    queryFn: () => call(api.GET("/reviews/{id}/log", { params: { path: { id } }, parseAs: "text" })),
  });
}

export function useReviewActions(id: number) {
  const { api } = useApi();
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: keys.reviews });
    void qc.invalidateQueries({ queryKey: keys.state });
  };
  return {
    retry: useMutation({ mutationFn: () => call(api.POST("/reviews/{id}/retry", { params: { path: { id } } })), onSuccess: refresh }),
    undo: useMutation({ mutationFn: () => call(api.POST("/reviews/{id}/undo", { params: { path: { id } } })), onSuccess: refresh }),
    approve: useMutation({
      mutationFn: (ref: string) => call(api.POST("/change-requests/{ref}/approve", { params: { path: { ref } } })),
      onSuccess: refresh,
    }),
  };
}
