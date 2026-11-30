import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useApi } from "../../api/ApiProvider";
import { call } from "../../api/client";
import { keys } from "../../api/keys";

export function useQueueActions() {
  const { api } = useApi();
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: keys.state });
    void qc.invalidateQueries({ queryKey: keys.reviews });
  };
  return {
    /** Always sends the scope explicitly: "changes" for Review changes, "full" for Review now / Full review. */
    reviewNow: useMutation({
      mutationFn: ({ ref, scope }: { ref: string; scope: "changes" | "full" }) =>
        call(api.POST("/change-requests/{ref}/review-now", { params: { path: { ref } }, body: { scope } })),
      onSuccess: refresh,
    }),
    retry: useMutation({
      mutationFn: (id: number) => call(api.POST("/reviews/{id}/retry", { params: { path: { id } } })),
      onSuccess: refresh,
    }),
  };
}
