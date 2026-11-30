import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "../../api/ApiProvider";
import { call } from "../../api/client";
import { keys } from "../../api/keys";
import type { ConnectionCreate, ConnectionUpdate } from "../../api/types";

export function useConnections() {
  const { api } = useApi();
  return useQuery({ queryKey: keys.connections, queryFn: () => call(api.GET("/connections")) });
}

export function useConnectionActions() {
  const { api } = useApi();
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: keys.connections });
    void qc.invalidateQueries({ queryKey: keys.state });
  };
  return {
    create: useMutation({
      mutationFn: (body: ConnectionCreate) => call(api.POST("/connections", { body })),
      onSuccess: refresh,
    }),
    test: useMutation({
      mutationFn: (id: string) => call(api.POST("/connections/{id}/test", { params: { path: { id } } })),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ConnectionUpdate }) =>
        call(api.PATCH("/connections/{id}", { params: { path: { id } }, body })),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => call(api.DELETE("/connections/{id}", { params: { path: { id } } })),
      onSuccess: refresh,
    }),
  };
}
