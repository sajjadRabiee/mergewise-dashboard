import { expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { TokenGate } from "./TokenGate";
import { fakeFetch, fixtures, json } from "../test/fixtures";

test("a wrong token shows the 401 message and is not saved", async () => {
  const onSaved = vi.fn();
  const f = fakeFetch(json(401, { error: { code: "unauthorized", message: "missing or invalid bearer token" } }));
  render(<TokenGate message={null} onSaved={onSaved} fetchImpl={f.impl} />);
  fireEvent.change(screen.getByLabelText("API token"), { target: { value: "wrong" } });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  expect(await screen.findByRole("alert")).toHaveProperty(
    "textContent",
    "The service answered 401: the token is wrong. Paste it again from the api-token file.",
  );
  expect(onSaved).not.toHaveBeenCalled();
});

test("a working token is saved", async () => {
  const onSaved = vi.fn();
  const f = fakeFetch(json(200, fixtures.state));
  render(<TokenGate message={null} onSaved={onSaved} fetchImpl={f.impl} />);
  fireEvent.change(screen.getByLabelText("API token"), { target: { value: " good \n" } });
  fireEvent.click(screen.getByRole("button", { name: "Connect" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ baseUrl: "", token: "good" }));
});
