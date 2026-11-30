import createClient, { type Client } from "openapi-fetch";
import type { paths } from "./types";
import type { Auth } from "./auth";

export type Api = Client<paths>;

/** Every failure the dashboard shows: the service's `{error: {code, message}}`, an HTTP status, or no connection. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

/** `${baseUrl}/api/v1`; an empty baseUrl means this page's origin. */
export function apiRoot(baseUrl: string): string {
  const base = baseUrl.trim().replace(/\/+$/, "") || globalThis.location.origin;
  return `${base}/api/v1`;
}

export function createApi(auth: Auth, fetchImpl: typeof fetch = (...a) => fetch(...a)): Api {
  const api = createClient<paths>({ baseUrl: apiRoot(auth.baseUrl), fetch: (req: Request) => fetchImpl(req) });
  api.use({
    onRequest({ request }) {
      request.headers.set("Authorization", `Bearer ${auth.token}`);
      return request;
    },
  });
  return api;
}

/** Path segment for an opaque change-request ref. */
export function encodeRef(ref: string): string {
  return encodeURIComponent(ref);
}

/** Awaits an openapi-fetch call and returns its data, or throws ApiError. */
export async function call<T>(p: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  let res: { data?: T; error?: unknown; response: Response };
  try {
    res = await p;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, "network", e instanceof Error ? e.message : String(e));
  }
  if (res.response.ok) return res.data as T;
  const body = res.error as { error?: { code?: unknown; message?: unknown } } | string | undefined;
  const status = res.response.status;
  if (body && typeof body === "object" && body.error && typeof body.error.code === "string") {
    return Promise.reject(new ApiError(status, body.error.code, String(body.error.message ?? body.error.code)));
  }
  throw new ApiError(status, `http-${status}`, typeof body === "string" && body ? body : `The service answered ${status}.`);
}
