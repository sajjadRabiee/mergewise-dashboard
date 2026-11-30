import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApi } from "../../api/ApiProvider";
import { call } from "../../api/client";
import { keys } from "../../api/keys";

export function useLessons() {
  const { api } = useApi();
  const qc = useQueryClient();
  return {
    lessons: useQuery({ queryKey: keys.lessons, queryFn: () => call(api.GET("/lessons")) }),
    undo: useMutation({
      mutationFn: (id: number) => call(api.POST("/lessons/{id}/undo", { params: { path: { id } } })),
      onSuccess: () => qc.invalidateQueries({ queryKey: keys.lessons }),
    }),
  };
}
