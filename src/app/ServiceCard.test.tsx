import { afterEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiProvider } from "../api/ApiProvider";
import { ServiceCard } from "./ServiceCard";
import { fixtures } from "../test/fixtures";

afterEach(() => vi.unstubAllGlobals());

test("Check now says Checking only while the request runs", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  vi.stubGlobal("fetch", async () => {
    await gate;
    return new Response(null, { status: 202 });
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiProvider auth={{ baseUrl: "http://x", token: "t" }} forget={() => {}} onUnauthorized={() => {}} theme="system" setTheme={() => {}}>
        <ServiceCard state={fixtures.state} live="open" />
      </ApiProvider>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Check now" }));
  expect(await screen.findByRole("button", { name: "Checking" })).toHaveProperty("disabled", true);
  release();
  await waitFor(() => expect(screen.getByRole("button", { name: "Check now" })).toHaveProperty("disabled", false));
});
