import { afterEach, describe, expect, test, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { renderWithApi } from "../test/render";
import { json } from "../test/fixtures";
import { OverviewView } from "../features/overview/OverviewView";
import { QueueView } from "../features/queue/QueueView";
import { ReviewsView } from "../features/reviews/ReviewsView";
import { ServiceCard } from "./ServiceCard";

afterEach(() => vi.unstubAllGlobals());

const down = () => new Response("", { status: 502 }); // the dev proxy with no service behind it
const crashed = () => json(500, { error: { code: "internal", message: "database is locked" } });
const refused = () => json(403, { error: { code: "bad-host", message: "requests must address 127.0.0.1 or localhost" } });

describe("a failing service is never shown as Loading or an empty list", () => {
  test("Overview, service down", async () => {
    renderWithApi(<OverviewView />, down);
    expect((await screen.findByRole("alert")).textContent).toBe(
      "No answer from the mergewise service at http://127.0.0.1:8766 (502). It isn't running, or the address is wrong.",
    );
    expect(screen.queryByText("Loading")).toBeNull();
  });

  test("Queue, service error", async () => {
    renderWithApi(<QueueView />, crashed);
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The mergewise service at http://127.0.0.1:8766 failed (500): database is locked",
    );
  });

  test("Reviews, refused", async () => {
    renderWithApi(<ReviewsView />, refused);
    const alerts = await screen.findAllByRole("alert");
    expect(alerts.map((a) => a.textContent)).toContain(
      "The mergewise service at http://127.0.0.1:8766 refused the request (403): requests must address 127.0.0.1 or localhost",
    );
    expect(screen.queryByRole("list", { name: "Reviews" })).toBeNull();
  });

  test("the sidebar card says it can't load the status", async () => {
    renderWithApi(<ServiceCard state={undefined} error={new Error("x")} live="down" />, down);
    expect(await screen.findByText("Status unavailable")).toBeTruthy();
    expect(screen.queryByText("Loading")).toBeNull();
  });

  test("a failed Check now is shown", async () => {
    const { fixtures } = await import("../test/fixtures");
    renderWithApi(<ServiceCard state={fixtures.state} live="open" />, crashed);
    screen.getByRole("button", { name: "Check now" }).click();
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe("The mergewise service at http://127.0.0.1:8766 failed (500): database is locked"),
    );
  });
});
