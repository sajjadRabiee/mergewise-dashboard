import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "../../api/ApiProvider";
import { call } from "../../api/client";
import { keys } from "../../api/keys";
import type { SettingsUpdate } from "../../api/types";

export function useSettings() {
  const { api } = useApi();
  const qc = useQueryClient();
  return {
    settings: useQuery({ queryKey: keys.settings, queryFn: () => call(api.GET("/settings")) }),
    health: useQuery({ queryKey: keys.health, queryFn: () => call(api.GET("/health")), refetchInterval: 60_000 }),
    save: useMutation({
      mutationFn: (body: SettingsUpdate) => call(api.PUT("/settings", { body })),
      onSuccess: (saved) => {
        qc.setQueryData(keys.settings, saved);
        void qc.invalidateQueries({ queryKey: keys.state });
      },
    }),
  };
}
