import { afterEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { renderWithApi } from "../../test/render";
import { json } from "../../test/fixtures";
import { AddConnection } from "./AddConnection";
import { TokenGate } from "../../app/TokenGate";

afterEach(() => vi.unstubAllGlobals());

// Browsers ignore autocomplete="off" on password fields and offer to save them; one-time-code opts out.
test("token fields opt out of password managers", () => {
  renderWithApi(<AddConnection onDone={() => {}} />, () => json(200, []));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByLabelText("Read token").getAttribute("autocomplete")).toBe("one-time-code");
  expect(screen.getByLabelText(/Write token/).getAttribute("autocomplete")).toBe("one-time-code");
});

test("the API token field opts out too", () => {
  render(<TokenGate message={null} onSaved={() => {}} />);
  expect(screen.getByLabelText("API token").getAttribute("autocomplete")).toBe("one-time-code");
});
