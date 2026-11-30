import { describe, expect, test } from "vitest";
import { ApiError, call, createApi, encodeRef } from "./client";
import { fakeFetch, fixtures, json } from "../test/fixtures";

const auth = { baseUrl: "http://127.0.0.1:8777", token: "t0k" };

describe("client", () => {
  test("encodes ref as one segment", () => {
    expect(encodeRef("gl-1:acme/backend/api:12")).toBe("gl-1%3Aacme%2Fbackend%2Fapi%3A12");
  });

  test("sends bearer token", async () => {
    const f = fakeFetch(json(200, fixtures.state));
    const api = createApi(auth, f.impl);
    const state = await call(api.GET("/state"));
    expect(state.service.running_review_id).toBe(42);
    expect(f.calls[0]!.headers.get("Authorization")).toBe("Bearer t0k");
    expect(f.calls[0]!.url).toBe("http://127.0.0.1:8777/api/v1/state");
  });

  test("same-origin base when baseUrl is empty", async () => {
    const f = fakeFetch(json(200, fixtures.health));
    await call(createApi({ baseUrl: "", token: "t" }, f.impl).GET("/health"));
    expect(new URL(f.calls[0]!.url).pathname).toBe("/api/v1/health");
  });

  test("posts review-now to encoded ref", async () => {
    const f = fakeFetch(new Response(null, { status: 202 }));
    const api = createApi(auth, f.impl);
    await call(api.POST("/change-requests/{ref}/review-now", { params: { path: { ref: "gl-1:acme/api:12" } } }));
    expect(f.calls[0]!.url).toBe("http://127.0.0.1:8777/api/v1/change-requests/gl-1%3Aacme%2Fapi%3A12/review-now");
  });

  test("client returns ApiError 401", async () => {
    const f = fakeFetch(json(401, { error: { code: "unauthorized", message: "missing or invalid bearer token" } }));
    const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 401, code: "unauthorized", message: "missing or invalid bearer token" });
  });

  test("error without a JSON body still has a code", async () => {
    const f = fakeFetch(new Response("bad gateway", { status: 502 }));
    const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
    expect(err).toMatchObject({ status: 502, code: "http-502" });
  });

  test("network failure is ApiError network", async () => {
    const f = fakeFetch(new TypeError("Failed to fetch"));
    const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 0, code: "network" });
  });
});
