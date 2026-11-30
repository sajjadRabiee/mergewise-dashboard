import type { Connection, ConnectionUpdate, RepoPage, Repo, ScopeMode } from "../../api/types";

export type PickerState = {
  scope: ScopeMode;
  selected: Set<string>;
  /** Repos the person ticked or unticked; host "watched" flags no longer override them. */
  decided: Set<string>;
  repos: Repo[];
  seenPages: Set<string>;
  nextPage: string | null;
  query: string;
  exhausted: boolean;
};

const FIRST = "";

export function initPicker(c: Connection): PickerState {
  return {
    scope: c.scope,
    selected: new Set(c.repos),
    decided: new Set(c.repos),
    repos: [],
    seenPages: new Set(),
    nextPage: null,
    query: "",
    exhausted: false,
  };
}

/**
 * Adds one page. De-duplicates by id and stops paging when a page token repeats, the last page is reached,
 * or a page brings nothing new (hosts and the dev stub can return the same page again).
 */
export function mergePage(s: PickerState, page: RepoPage, requested: string | null): PickerState {
  const token = requested ?? FIRST;
  if (s.seenPages.has(token)) return { ...s, exhausted: true };
  const seenPages = new Set(s.seenPages).add(token);
  const ids = new Set(s.repos.map((r) => r.id));
  const fresh = page.repos.filter((r) => !ids.has(r.id) && ids.add(r.id));
  const selected = new Set(s.selected);
  for (const r of fresh) if (r.watched && !s.decided.has(r.full_name)) selected.add(r.full_name);
  const exhausted = page.next_page === null || seenPages.has(page.next_page) || fresh.length === 0;
  return { ...s, repos: [...s.repos, ...fresh], seenPages, selected, nextPage: page.next_page, exhausted };
}

export function toggle(s: PickerState, fullName: string): PickerState {
  const selected = new Set(s.selected);
  if (!selected.delete(fullName)) selected.add(fullName);
  return { ...s, selected, decided: new Set(s.decided).add(fullName) };
}

export const setScope = (s: PickerState, scope: ScopeMode): PickerState => ({ ...s, scope });

export const setQuery = (s: PickerState, query: string): PickerState => ({
  ...s,
  query,
  repos: [],
  seenPages: new Set(),
  nextPage: null,
  exhausted: false,
});

export function saveBody(s: PickerState): ConnectionUpdate {
  return s.scope === "all" ? { scope: "all", repos: [] } : { scope: "selected", repos: [...s.selected].sort() };
}

export function pickerSummary(s: PickerState, account: string | null): string {
  if (s.scope === "all") return `Watching all repos ${account ?? "the token"} can see`;
  return `${s.selected.size} selected`;
}
