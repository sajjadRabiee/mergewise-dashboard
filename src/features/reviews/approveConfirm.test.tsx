import { afterEach, expect, test, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { renderWithApi } from "../../test/render";
import { fixtures, json } from "../../test/fixtures";
import { ReviewDetailPanel } from "./ReviewDetail";

afterEach(() => vi.unstubAllGlobals());

test("Approve asks first and posts only after confirming", async () => {
  const posts: string[] = [];
  const detail = fixtures.reviewDetail;
  detail.members[0]!.can_write = true;
  renderWithApi(<ReviewDetailPanel id={41} now={new Date("2026-11-30T10:00:30Z")} timeoutS={1800} />, (req) => {
    if (req.method === "POST") {
      posts.push(new URL(req.url).pathname);
      return json(200, { ok: true });
    }
    return json(200, detail);
  });
  fireEvent.click(await screen.findByRole("button", { name: "Approve on GitHub" }));
  const dialog = screen.getByRole("dialog", { name: "Approve acme/cli#5" });
  expect(dialog.textContent).toContain("You can't take it back from here.");
  expect(posts).toEqual([]);
  fireEvent.click(within(dialog).getByRole("button", { name: "Approve" }));
  await waitFor(() => expect(posts).toEqual(["/api/v1/change-requests/gh-2%3Aacme%2Fcli%3A5/approve"]));
});
