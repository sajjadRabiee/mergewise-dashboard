import { afterEach, expect, test, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { ApiProvider } from "../../api/ApiProvider";
import { useConnectionActions } from "./useConnections";
import { fixtures, json } from "../../test/fixtures";

const SECRET = "github_pat_secret_value_123";

/** Everything TanStack keeps: mutation states (incl. variables) and query data. */
const dump = (qc: QueryClient) =>
  JSON.stringify([qc.getMutationCache().getAll().map((m) => m.state), qc.getQueryCache().getAll().map((q) => q.state)]);

function setup(respond: () => Response) {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  vi.stubGlobal("fetch", async () => {
    await gate;
    return respond();
  });
  const qc = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <ApiProvider auth={{ baseUrl: "http://x", token: "t" }} forget={() => {}} onUnauthorized={() => {}} theme="system" setTheme={() => {}}>
        {children}
      </ApiProvider>
    </QueryClientProvider>
  );
  const { result } = renderHook(() => useConnectionActions(), { wrapper });
  return { qc, result, release };
}

afterEach(() => vi.unstubAllGlobals());

test("no token stays cached after a successful add", async () => {
  const { qc, result, release } = setup(() => json(201, fixtures.createdConnection));
  const onSuccess = vi.fn();
  act(() =>
    result.current.create.run(
      { host_kind: "github", base_url: "https://github.com", label: "GitHub", read_token: SECRET, write_token: SECRET },
      { onSuccess },
    ),
  );
  await waitFor(() => expect(dump(qc)).toContain(SECRET));
  release();
  await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(fixtures.createdConnection));
  await waitFor(() => expect(dump(qc)).not.toContain(SECRET));
});

test("no token stays cached after a refused update", async () => {
  const { qc, result, release } = setup(() =>
    json(422, { error: { code: "read-token-can-write", message: "the read token can write; use a read-only token" } }),
  );
  const onError = vi.fn();
  act(() => result.current.update.run({ id: "gl-1", body: { read_token: SECRET } }, { onError }));
  await waitFor(() => expect(dump(qc)).toContain(SECRET));
  release();
  await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "read-token-can-write" })));
  await waitFor(() => expect(dump(qc)).not.toContain(SECRET));
});
