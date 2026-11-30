import { describe, expect, test } from "vitest";
import { ApiError, call, createApi, normalizeBaseUrl } from "./client";
import { fakeFetch, fixtures, json } from "../test/fixtures";

const auth = { baseUrl: "http://127.0.0.1:8777", token: "t0k" };

describe("client", () => {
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

  test("encodes a ref with / and : as one path segment", async () => {
    const f = fakeFetch(new Response(null, { status: 202 }));
    await call(createApi(auth, f.impl).POST("/change-requests/{ref}/review-now", { params: { path: { ref: "gl-1:acme/backend/api:12" } }, body: { scope: "full" } }));
    expect(f.calls[0]!.url).toBe("http://127.0.0.1:8777/api/v1/change-requests/gl-1%3Aacme%2Fbackend%2Fapi%3A12/review-now");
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
    const f = fakeFetch(new Response("not found", { status: 404 }));
    const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
    expect(err).toMatchObject({ status: 404, code: "http-404" });
  });

  test("an empty 502, 503 or 504 (a proxy with no service behind it) is unreachable", async () => {
    for (const status of [502, 503, 504]) {
      const f = fakeFetch(new Response("", { status }));
      const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
      expect(err).toMatchObject({ status, code: "unreachable" });
    }
  });

  test("a proxy's HTML 502 page is unreachable too, and not shown", async () => {
    const f = fakeFetch(new Response("<html><h1>502 Bad Gateway</h1></html>", { status: 502 }));
    const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
    expect(err).toMatchObject({ status: 502, code: "unreachable", message: "No answer from the service (502)." });
  });

  test("a JSON error from the service keeps its code even on 502", async () => {
    const f = fakeFetch(json(502, { error: { code: "token-expired", message: "the host answered 401 for connection gl-1" } }));
    const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
    expect(err).toMatchObject({ status: 502, code: "token-expired", message: "the host answered 401 for connection gl-1" });
  });

  test("a non-JSON error body is not shown raw", async () => {
    const f = fakeFetch(new Response("<html><body><h1>Internal Server Error</h1></body></html>", { status: 500 }));
    const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
    expect(err).toMatchObject({ status: 500, code: "http-500", message: "The service answered 500." });
  });

  test("network failure is ApiError network", async () => {
    const f = fakeFetch(new TypeError("Failed to fetch"));
    const err = await call(createApi(auth, f.impl).GET("/state")).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 0, code: "network" });
  });
});

describe("normalizeBaseUrl", () => {
  test("adds a missing scheme, drops /api/v1 and trailing slashes", () => {
    expect(normalizeBaseUrl("localhost:8766")).toBe("http://localhost:8766");
    expect(normalizeBaseUrl("http://127.0.0.1:8766/api/v1/")).toBe("http://127.0.0.1:8766");
    expect(normalizeBaseUrl(" https://mergewise.example/ ")).toBe("https://mergewise.example");
    expect(normalizeBaseUrl("http://127.0.0.1:8766/api/v1")).toBe("http://127.0.0.1:8766");
  });

  test("empty stays empty (this page's origin)", () => {
    expect(normalizeBaseUrl("")).toBe("");
    expect(normalizeBaseUrl("   ")).toBe("");
  });

  test("the client uses the normalised address", async () => {
    const f = fakeFetch(json(200, fixtures.health));
    await call(createApi({ baseUrl: "127.0.0.1:8766/api/v1", token: "t" }, f.impl).GET("/health"));
    expect(f.calls[0]!.url).toBe("http://127.0.0.1:8766/api/v1/health");
  });
});
