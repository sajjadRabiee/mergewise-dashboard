import { expect, test, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import examples from "../test/examples.json";
import { useEvents } from "./useEvents";
import { fakeFetch } from "../test/fixtures";

const never = () => new Promise<Response>(() => {}) as unknown as Response;

function setup(body: string) {
  const qc = new QueryClient();
  const f = fakeFetch(() => new Response(body), never);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  return { qc, f, wrapper };
}

test("useEvents invalidates the finished review", async () => {
  const { qc, f, wrapper } = setup('event: review-finished\ndata: {"review_id": 42, "status": "done", "verdict": "none"}\n\n');
  const spy = vi.spyOn(qc, "invalidateQueries");
  renderHook(() => useEvents({ baseUrl: "http://x", token: "t" }, () => {}, f.impl), { wrapper });
  await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: ["reviews", 42] }, { cancelRefetch: false }));
  expect(spy).toHaveBeenCalledWith({ queryKey: ["state"] }, { cancelRefetch: false });
});

test("a burst of events refetches state once", async () => {
  const { f, wrapper } = setup(examples.getEvents as string);
  let fetches = 0;
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const { result } = renderHook(
    () => {
      const q = useQuery({
        queryKey: ["state"],
        queryFn: async () => {
          fetches++;
          if (fetches > 1) await gate;
          return fetches;
        },
      });
      useEvents({ baseUrl: "http://x", token: "t" }, () => {}, f.impl);
      return q;
    },
    { wrapper },
  );
  await waitFor(() => expect(fetches).toBe(2));
  release();
  await waitFor(() => expect(result.current.isFetching).toBe(false));
  expect(fetches).toBe(2);
});
