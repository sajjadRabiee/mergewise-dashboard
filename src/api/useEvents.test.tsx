import { expect, test, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useEvents } from "./useEvents";
import { fakeFetch } from "../test/fixtures";

test("useEvents invalidates the finished review", async () => {
  const qc = new QueryClient();
  const spy = vi.spyOn(qc, "invalidateQueries");
  const f = fakeFetch(
    () => new Response('event: review-finished\ndata: {"review_id": 42, "status": "done", "verdict": "none"}\n\n'),
    () => new Promise<Response>(() => {}) as unknown as Response,
  );
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  renderHook(() => useEvents({ baseUrl: "http://x", token: "t" }, () => {}, f.impl), { wrapper });
  await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: ["reviews", 42] }));
  expect(spy).toHaveBeenCalledWith({ queryKey: ["state"] });
});
