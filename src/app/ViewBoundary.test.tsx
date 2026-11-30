import { expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ViewBoundary } from "./ViewBoundary";

function Broken(): never {
  throw new TypeError("Cannot read properties of undefined (reading 'length')");
}

test("a view that throws shows a message, the error in details, and a reload button", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const onReload = vi.fn();
  render(
    <div>
      <nav>
        <a href="#queue">Queue</a>
      </nav>
      <ViewBoundary onReload={onReload}>
        <Broken />
      </ViewBoundary>
    </div>,
  );
  expect(screen.getByRole("alert").textContent).toContain("This view hit an unexpected response");
  const details = screen.getByText("Error details").closest("details")!;
  expect(details.open).toBe(false);
  expect(details.textContent).toContain("Cannot read properties of undefined (reading 'length')");
  fireEvent.click(screen.getByRole("button", { name: "Reload" }));
  expect(onReload).toHaveBeenCalledOnce();
  expect(screen.getByRole("link", { name: "Queue" })).toBeTruthy();
  vi.restoreAllMocks();
});
