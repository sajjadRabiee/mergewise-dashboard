import { describe, expect, test } from "vitest";
import { initPicker, mergePage, pickerSummary, saveBody, setQuery, setScope, toggle } from "./repoPickerModel";
import { fixtures } from "../../test/fixtures";

const conn = () => ({ ...fixtures.createdConnection, repos: [] as string[] });

describe("repo picker", () => {
  test("mergePage stops on repeated page", () => {
    let s = mergePage(initPicker(conn()), fixtures.repoPage, null);
    expect(s).toMatchObject({ nextPage: "2", exhausted: false });
    s = mergePage(s, fixtures.repoPage, "2");
    expect(s.repos).toHaveLength(2);
    expect(s.exhausted).toBe(true);
    s = mergePage(s, fixtures.repoPage, "2");
    expect(s.repos).toHaveLength(2);
  });

  test("last page is exhausted", () => {
    expect(mergePage(initPicker(conn()), { ...fixtures.repoPage, next_page: null }, null).exhausted).toBe(true);
  });

  test("watched repos preselected", () => {
    const s = mergePage(initPicker(conn()), fixtures.repoPage, null);
    expect([...s.selected]).toEqual(["acme/api"]);
  });

  test("a repo unticked by the user stays unticked on later pages", () => {
    let s = mergePage(initPicker(conn()), fixtures.repoPage, null);
    s = toggle(s, "acme/api");
    s = mergePage(s, { repos: fixtures.repoPage.repos, next_page: "3" }, "2");
    expect(s.selected.has("acme/api")).toBe(false);
  });

  test("saveBody", () => {
    let s = mergePage(initPicker(conn()), fixtures.repoPage, null);
    s = toggle(s, "acme/docs");
    expect(saveBody(s)).toEqual({ scope: "selected", repos: ["acme/api", "acme/docs"] });
    expect(saveBody(setScope(s, "all"))).toEqual({ scope: "all", repos: [] });
  });

  test("setQuery keeps selection and resets pages", () => {
    let s = mergePage(initPicker(conn()), fixtures.repoPage, null);
    s = setQuery(s, "doc");
    expect(s).toMatchObject({ query: "doc", repos: [], nextPage: null, exhausted: false });
    expect(s.seenPages.size).toBe(0);
    expect([...s.selected]).toEqual(["acme/api"]);
  });

  test("pickerSummary", () => {
    const s = mergePage(initPicker(conn()), fixtures.repoPage, null);
    expect(pickerSummary(s, "alice")).toBe("1 selected");
    expect(pickerSummary(setScope(s, "all"), "alice")).toBe("Watching all repos alice can see");
  });

  test("initPicker starts from the connection", () => {
    const s = initPicker(fixtures.connections[0]!);
    expect(s.scope).toBe("selected");
    expect([...s.selected]).toEqual(["acme/api", "acme/web"]);
  });
});
