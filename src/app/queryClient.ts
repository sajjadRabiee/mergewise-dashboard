import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "../api/client";

const is401 = (e: unknown) => e instanceof ApiError && e.status === 401;

/**
 * The app's query client. Any 401 (the API token is wrong or was rotated) drops every cached response, so a
 * later session (maybe against another service) never shows the old one's data, then logs out.
 */
export function makeQueryClient(onUnauthorized: () => void): QueryClient {
  const unauthorized = () => {
    qc.clear();
    onUnauthorized();
  };
  const qc: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (e) => is401(e) && unauthorized() }),
    mutationCache: new MutationCache({ onError: (e) => is401(e) && unauthorized() }),
    defaultOptions: {
      queries: { retry: (n, e) => !is401(e) && !(e instanceof ApiError && e.status === 404) && n < 2 },
    },
  });
  return qc;
}
