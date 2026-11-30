import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "../api/ApiProvider";
import { call } from "../api/client";
import { keys } from "../api/keys";

/** GET /state, shared by the shell and the views. SSE keeps it fresh; the interval is the fallback. */
export function useServiceState() {
  const { api } = useApi();
  return useQuery({ queryKey: keys.state, queryFn: () => call(api.GET("/state")), refetchInterval: 60_000 });
}

export function useServiceActions() {
  const { api } = useApi();
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: keys.state });
  return {
    checkNow: useMutation({ mutationFn: () => call(api.POST("/check-now")), onSuccess: done }),
    pause: useMutation({
      mutationFn: (reason?: string) => call(api.POST("/service/pause", { body: reason ? { reason } : {} })),
      onSuccess: done,
    }),
    resume: useMutation({ mutationFn: () => call(api.POST("/service/resume")), onSuccess: done }),
  };
}
