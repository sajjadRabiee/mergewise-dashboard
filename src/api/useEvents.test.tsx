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

test("state-changed also refreshes lessons and settings", async () => {
  const { qc, f, wrapper } = setup("event: state-changed\ndata: {}\n\n");
  const spy = vi.spyOn(qc, "invalidateQueries");
  renderHook(() => useEvents({ baseUrl: "http://x", token: "t" }, () => {}, f.impl), { wrapper });
  await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: ["lessons"] }, { cancelRefetch: false }));
  expect(spy).toHaveBeenCalledWith({ queryKey: ["settings"] }, { cancelRefetch: false });
});

test("everything is refetched when the stream reconnects, not on the first connect", async () => {
  const qc = new QueryClient();
  const spy = vi.spyOn(qc, "invalidateQueries");
  const f = fakeFetch(
    () => new Response(": connected\n\n"),
    () => new Response(": connected\n\n"),
    never,
  );
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  vi.useFakeTimers({ shouldAdvanceTime: true });
  try {
    renderHook(() => useEvents({ baseUrl: "http://x", token: "t" }, () => {}, f.impl), { wrapper });
    await waitFor(() => expect(f.calls.length).toBeGreaterThanOrEqual(2), { timeout: 5000 });
    await vi.advanceTimersByTimeAsync(3000);
    await waitFor(() => expect(f.calls.length).toBe(3));
    // Connection 1 opens (no refetch), connection 2 opens again (refetch everything), connection 3 never answers.
    const all = spy.mock.calls.filter((c) => c[0] === undefined);
    expect(all).toHaveLength(1);
  } finally {
    vi.useRealTimers();
  }
});
