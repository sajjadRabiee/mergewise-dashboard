import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi } from "vitest";
import type { ReactElement } from "react";
import { ApiProvider } from "../api/ApiProvider";

/** Renders `ui` with a query client (no retries) and the API context, answering every request with `respond`. */
export function renderWithApi(ui: ReactElement, respond: (req: Request) => Response | Promise<Response>) {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) =>
    respond(input instanceof Request ? input : new Request(input, init)),
  );
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ApiProvider auth={{ baseUrl: "http://127.0.0.1:8766", token: "t" }} forget={() => {}} onUnauthorized={() => {}} theme="system" setTheme={() => {}}>
        {ui}
      </ApiProvider>
    </QueryClientProvider>,
  );
}
