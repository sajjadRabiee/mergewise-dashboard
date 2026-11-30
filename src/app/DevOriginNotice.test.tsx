import { expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import { DevOriginNotice } from "./DevOriginNotice";

test("development builds say this origin is for development only", () => {
  render(<DevOriginNotice dev />);
  expect(screen.getByRole("note").textContent).toBe(
    "Development origin. Other local dev servers can share it and read the saved token; for everyday use, open the dashboard the mergewise service serves.",
  );
});

test("production builds show nothing", () => {
  const { container } = render(<DevOriginNotice dev={false} />);
  expect(container.textContent).toBe("");
});
