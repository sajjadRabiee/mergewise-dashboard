import { afterEach, expect, test, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { renderWithApi } from "../../test/render";
import { json } from "../../test/fixtures";
import { AddConnection } from "./AddConnection";

afterEach(() => vi.unstubAllGlobals());

const MESSAGE =
  "no usable keyring: set MERGEWISE_TOKEN_GL_1_READ (and MERGEWISE_TOKEN_GL_1_WRITE) in the service environment, then add the connection again with id gl-1";

test("keyring-unavailable shows the message verbatim with a copy button", async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
  renderWithApi(<AddConnection onDone={() => {}} />, () => json(422, { error: { code: "keyring-unavailable", message: MESSAGE } }));
  fireEvent.click(screen.getByText("Advanced: connection id"));
  fireEvent.change(screen.getByLabelText("Connection id"), { target: { value: "gl-1" } });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  fireEvent.change(screen.getByLabelText("Read token"), { target: { value: "tok" } });
  fireEvent.click(screen.getByRole("button", { name: "Check token and add" }));
  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toContain(MESSAGE);
  fireEvent.click(screen.getByRole("button", { name: "Copy" }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(MESSAGE));
  expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
});
