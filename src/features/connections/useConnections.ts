import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "../../api/ApiProvider";
import { call } from "../../api/client";
import { keys } from "../../api/keys";
import type { Connection, ConnectionCreate, ConnectionUpdate } from "../../api/types";

export function useConnections() {
  const { api } = useApi();
  return useQuery({ queryKey: keys.connections, queryFn: () => call(api.GET("/connections")) });
}

type RunCallbacks<D> = { onSuccess?: (data: D) => void; onError?: (error: Error) => void };

/**
 * A mutation whose variables carry host tokens. As soon as it settles it is reset and, with gcTime 0, dropped
 * from the mutation cache, so no token outlives the request in memory. Callers get only the data or the error,
 * never the variables, and keep whatever they need to show themselves.
 */
function useSecretMutation<V, D>(mutationFn: (v: V) => Promise<D>, onDone: () => void) {
  const m = useMutation({ mutationFn, onSuccess: onDone, gcTime: 0 });
  return {
    run: (v: V, cb: RunCallbacks<D> = {}) =>
      m.mutate(v, {
        onSuccess: (d) => cb.onSuccess?.(d),
        onError: (e) => cb.onError?.(e),
        onSettled: () => m.reset(),
      }),
    isPending: m.isPending,
  };
}

export function useConnectionActions() {
  const { api } = useApi();
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: keys.connections });
    void qc.invalidateQueries({ queryKey: keys.state });
  };
  return {
    create: useSecretMutation<ConnectionCreate, Connection>((body) => call(api.POST("/connections", { body })), refresh),
    update: useSecretMutation<{ id: string; body: ConnectionUpdate }, Connection>(
      ({ id, body }) => call(api.PATCH("/connections/{id}", { params: { path: { id } }, body })),
      refresh,
    ),
    test: useMutation({
      mutationFn: (id: string) => call(api.POST("/connections/{id}/test", { params: { path: { id } } })),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => call(api.DELETE("/connections/{id}", { params: { path: { id } } })),
      onSuccess: refresh,
    }),
  };
}
