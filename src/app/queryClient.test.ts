import { expect, test, vi } from "vitest";
import { makeQueryClient } from "./queryClient";
import { ApiError } from "../api/client";

const unauthorized = () => Promise.reject(new ApiError(401, "unauthorized", "missing or invalid bearer token"));

test("a 401 from a query logs out and drops every cached response", async () => {
  const onUnauthorized = vi.fn();
  const qc = makeQueryClient(onUnauthorized);
  qc.setQueryData(["state"], { queue: ["secret title"] });
  await qc.fetchQuery({ queryKey: ["reviews"], queryFn: unauthorized, retry: false }).catch(() => {});
  expect(onUnauthorized).toHaveBeenCalledOnce();
  expect(qc.getQueryData(["state"])).toBeUndefined();
});

test("a 401 from a mutation does the same", async () => {
  const onUnauthorized = vi.fn();
  const qc = makeQueryClient(onUnauthorized);
  qc.setQueryData(["state"], { queue: ["secret title"] });
  await qc.getMutationCache().build(qc, { mutationFn: unauthorized }).execute(undefined).catch(() => {});
  expect(onUnauthorized).toHaveBeenCalledOnce();
  expect(qc.getQueryData(["state"])).toBeUndefined();
});

test("other errors keep the cache and the session", async () => {
  const onUnauthorized = vi.fn();
  const qc = makeQueryClient(onUnauthorized);
  qc.setQueryData(["state"], { ok: true });
  await qc
    .fetchQuery({ queryKey: ["reviews"], queryFn: () => Promise.reject(new ApiError(500, "internal", "x")), retry: false })
    .catch(() => {});
  expect(onUnauthorized).not.toHaveBeenCalled();
  expect(qc.getQueryData(["state"])).toEqual({ ok: true });
});

test("401 and 404 are not retried, others are retried twice", () => {
  const retry = makeQueryClient(() => {}).getDefaultOptions().queries!.retry as (n: number, e: unknown) => boolean;
  expect(retry(0, new ApiError(401, "unauthorized", ""))).toBe(false);
  expect(retry(0, new ApiError(404, "not_found", ""))).toBe(false);
  expect(retry(1, new ApiError(500, "internal", ""))).toBe(true);
  expect(retry(2, new ApiError(500, "internal", ""))).toBe(false);
});
