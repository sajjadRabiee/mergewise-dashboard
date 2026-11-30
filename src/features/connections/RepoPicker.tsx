import { useEffect, useRef, useState } from "react";
import { useApi } from "../../api/ApiProvider";
import { call } from "../../api/client";
import type { Connection } from "../../api/types";
import { Button } from "../../ui/Button";
import { Input } from "../../ui/Field";
import { Note } from "../../ui/Note";
import { Segmented } from "../../ui/Segmented";
import { initPicker, mergePage, pickerSummary, saveBody, setQuery, setScope, toggle, type PickerState } from "./repoPickerModel";
import { useConnectionActions } from "./useConnections";

function useRepoPages(c: Connection) {
  const { api } = useApi();
  const [s, setS] = useState<PickerState>(() => initPicker(c));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(s);
  latest.current = s;

  async function load(query: string, page: string | null) {
    setLoading(true);
    setError(null);
    try {
      const res = await call(
        api.GET("/connections/{id}/repos", {
          params: { path: { id: c.id }, query: { query, ...(page !== null ? { page } : {}) } },
        }),
      );
      setS((prev) => (prev.query === query ? mergePage(prev, res, page) : prev));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  const query = s.query;
  useEffect(() => {
    const t = setTimeout(() => void load(query, null), query ? 300 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, c.id]);

  return { s, setS, loading, error, loadMore: () => void load(latest.current.query, latest.current.nextPage) };
}

export function RepoPicker({ connection: c, onSaved }: { connection: Connection; onSaved: () => void }) {
  const { s, setS, loading, error, loadMore } = useRepoPages(c);
  const { update } = useConnectionActions();
  const [saveError, setSaveError] = useState<string | null>(null);
  const who = c.account ?? "the token";
  return (
    <div className="grid gap-[18px]">
      <Segmented
        label="Which repos to watch"
        value={s.scope}
        onChange={(v) => setS((p) => setScope(p, v))}
        options={[
          { value: "selected", label: "Selected repos" },
          { value: "all", label: "All repos this token can see" },
        ]}
      />
      {s.scope === "all" ? (
        <div className="grid max-w-[72ch] gap-2 rounded-control p-4 shadow-[inset_0_0_0_1px_var(--rule)]">
          <b>
            mergewise reviews change requests in any repo {who} can see, but only those where {who} is a requested
            reviewer.
          </b>
          <span className="text-ink-2">
            {c.host_kind === "github"
              ? `On GitHub that includes pull requests ${who} already reviewed, so a new push is reviewed again. `
              : ""}
            Repos {who} gains access to later are watched too.
          </span>
        </div>
      ) : (
        <div className="overflow-hidden rounded-control shadow-[inset_0_0_0_1px_var(--rule)]">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-rule bg-paper px-3 py-2.5">
            <Input
              type="search"
              placeholder="Filter repos"
              aria-label="Filter repos"
              className="h-8 max-w-[320px] bg-surface"
              value={s.query}
              onChange={(e) => setS((p) => setQuery(p, e.target.value))}
            />
            <span className="text-[13.5px] text-ink-2" aria-live="polite">
              {pickerSummary(s, c.account)}
            </span>
          </div>
          {s.repos.map((r) => (
            <label
              key={r.id}
              className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-rule px-3.5 py-[9px] first-of-type:border-t-0 hover:bg-sunk"
            >
              <input
                type="checkbox"
                className="size-4 accent-[var(--ink)]"
                checked={s.selected.has(r.full_name)}
                onChange={() => setS((p) => toggle(p, r.full_name))}
              />
              <span className="truncate font-mono text-[13px]">{r.full_name}</span>
              <a href={r.web_url} target="_blank" rel="noreferrer" className="text-[13px] text-ink-3">
                Open
              </a>
            </label>
          ))}
          {error && (
            <div className="border-t border-rule p-3">
              <Note tone="red" role="alert">
                {error}
              </Note>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-rule px-3.5 py-2.5 text-[13.5px] text-ink-2">
            <span>
              {loading
                ? "Loading repos"
                : s.repos.length === 0
                  ? s.query
                    ? `No repo matches "${s.query}".`
                    : `${who} can't see any repos with this token.`
                  : `Showing ${s.repos.length} repo${s.repos.length === 1 ? "" : "s"}`}
            </span>
            {!s.exhausted && s.nextPage !== null && (
              <Button size="sm" onClick={loadMore} disabled={loading}>
                Load more
              </Button>
            )}
          </div>
        </div>
      )}
      {saveError && (
        <Note tone="red" role="alert">
          {saveError}
        </Note>
      )}
      <div className="flex justify-end gap-2">
        <Button
          variant="primary"
          disabled={update.isPending}
          onClick={() => {
            setSaveError(null);
            update.run({ id: c.id, body: saveBody(s) }, { onSuccess: onSaved, onError: (e) => setSaveError(e.message) });
          }}
        >
          Save repos
        </Button>
      </div>
    </div>
  );
}
