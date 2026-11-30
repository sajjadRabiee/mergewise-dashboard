import { describe, expect, test } from "vitest";
import { addReducer, addedNote, createBody, initAdd, type AddState } from "./addConnectionModel";
import { ApiError } from "../../api/client";
import { fixtures } from "../../test/fixtures";

const toTokens = (s: AddState) => addReducer(s, { type: "next" });

describe("add connection", () => {
  test("starts on GitHub defaults", () => {
    expect(initAdd()).toMatchObject({ step: "host", host: "github", baseUrl: "https://github.com", label: "GitHub" });
  });

  test("host switch replaces untouched fields", () => {
    const s = addReducer(initAdd(), { type: "setHost", host: "gitlab" });
    expect(s).toMatchObject({ baseUrl: "https://gitlab.com", label: "GitLab" });
  });

  test("host switch keeps edited label", () => {
    let s = addReducer(initAdd(), { type: "setField", field: "label", value: "Work" });
    s = addReducer(s, { type: "setHost", host: "gitlab" });
    expect(s).toMatchObject({ baseUrl: "https://gitlab.com", label: "Work" });
  });

  test("next and back keep host fields", () => {
    const t = toTokens(addReducer(initAdd(), { type: "setField", field: "label", value: "Mine" }));
    expect(t).toMatchObject({ step: "tokens", label: "Mine", readToken: "", writeToken: "", error: null });
    expect(addReducer(t, { type: "back" })).toMatchObject({ step: "host", label: "Mine" });
  });

  test("createBody omits empty write token and trims", () => {
    let s = toTokens(initAdd());
    s = addReducer(s, { type: "setField", field: "readToken", value: " github_pat_example_read\n" });
    if (s.step !== "tokens") throw new Error("expected tokens step");
    const body = createBody(s);
    expect(body).toEqual({ host_kind: "github", base_url: "https://github.com", label: "GitHub", read_token: "github_pat_example_read" });
    expect("write_token" in body).toBe(false);
  });

  test("created clears tokens", () => {
    let s = toTokens(initAdd());
    s = addReducer(s, { type: "setField", field: "readToken", value: "github_pat_example_read" });
    s = addReducer(s, { type: "submit" });
    s = addReducer(s, { type: "created", connection: fixtures.createdConnection });
    expect(s.step).toBe("repos");
    expect(JSON.stringify(s)).not.toContain("github_pat_example_read");
  });

  test("422 shows message on tokens step", () => {
    let s = toTokens(initAdd());
    s = addReducer(s, { type: "setField", field: "readToken", value: "tok" });
    s = addReducer(s, { type: "submit" });
    s = addReducer(s, {
      type: "failed",
      error: new ApiError(422, "read-token-can-write", "the read token can write; use a read-only token"),
    });
    expect(s).toMatchObject({
      step: "tokens",
      submitting: false,
      readToken: "tok",
      error: "The read token can write. Create a read-only token and paste it again.",
    });
    const other = addReducer(s, { type: "failed", error: new ApiError(422, "invalid", "base_url is not a URL") });
    expect(other).toMatchObject({ error: "base_url is not a URL" });
  });

  test("addedNote", () => {
    expect(addedNote(fixtures.createdConnection)).toBe(
      "Added GitHub as alice. Read-only not verified: GitHub doesn't report a fine-grained token's permissions. Nothing is watched yet; pick repos below.",
    );
    expect(addedNote({ ...fixtures.connections[0]!, repos: [] })).toBe(
      "Added Work GitLab as alice. Read token is read-only (checked). Nothing is watched yet; pick repos below.",
    );
  });
});
