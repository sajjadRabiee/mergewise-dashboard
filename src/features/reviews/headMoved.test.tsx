import { afterEach, expect, test, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import { renderWithApi } from "../../test/render";
import { fixtures, json } from "../../test/fixtures";
import { ReviewDetailPanel } from "./ReviewDetail";

afterEach(() => vi.unstubAllGlobals());

test("approve on a moved head says to review again and offers Review changes", async () => {
  const detail = fixtures.reviewDetail;
  detail.members[0]!.can_write = true;
  const posts: string[] = [];
  renderWithApi(<ReviewDetailPanel id={41} now={new Date("2026-11-30T10:00:30Z")} timeoutS={1800} />, async (req) => {
    if (req.method !== "POST") return json(200, detail);
    posts.push(`${new URL(req.url).pathname} ${await req.text()}`);
    return req.url.endsWith("/approve")
      ? json(409, { error: { code: "head-moved", message: "the head moved since the review (c3a9f001 -> d41e0b77); review it first" } })
      : new Response(null, { status: 202 });
  });
  fireEvent.click(await screen.findByRole("button", { name: "Approve on GitHub" }));
  fireEvent.click(within(screen.getByRole("dialog", { name: "Approve acme/cli#5" })).getByRole("button", { name: "Approve" }));
  expect((await screen.findByRole("alert")).textContent).toBe("New commits since this review; review again before approving.");
  fireEvent.click(screen.getByRole("button", { name: "Review changes" }));
  await vi.waitFor(() => expect(posts[1]).toBe('/api/v1/change-requests/gh-2%3Aacme%2Fcli%3A5/review-now {"scope":"changes"}'));
});
