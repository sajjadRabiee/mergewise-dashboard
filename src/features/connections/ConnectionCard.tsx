import { useState, type FormEvent } from "react";
import type { Connection } from "../../api/types";
import { Button } from "../../ui/Button";
import { Field, Input } from "../../ui/Field";
import { HostBadge } from "../../ui/HostBadge";
import { Note } from "../../ui/Note";
import { Panel } from "../../ui/Panel";
import { connectionFacts, connectionMeta, editBody, hostName, testSummary, type FactTone } from "./connectionsModel";
import { RepoPicker } from "./RepoPicker";
import { useConnectionActions } from "./useConnections";

const FACT_CLASS: Record<FactTone, string> = {
  ok: "font-semibold text-st-green",
  warn: "font-semibold text-st-orange",
  bad: "font-semibold text-st-red",
  plain: "",
  faint: "text-ink-3",
};

type Mode = "view" | "edit" | "remove" | "repos";

export function ConnectionCard({ c, now }: { c: Connection; now: Date }) {
  const [mode, setMode] = useState<Mode>("view");
  const a = useConnectionActions();
  const host = hostName(c.host_kind);
  const tested = a.test.data && a.test.variables === c.id ? testSummary(a.test.data, host) : null;
  const failing = Boolean(c.last_error);

  return (
    <Panel as="section" aria-labelledby={`conn-${c.id}`} className="px-[18px] py-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3.5 max-[760px]:grid-cols-[auto_minmax(0,1fr)]">
        <HostBadge kind={c.host_kind} size="md" />
        <div>
          <h3 id={`conn-${c.id}`} className="text-base font-bold tracking-[-0.01em]">
            {c.label}
          </h3>
          <div className="mt-0.5 text-[13.5px] text-ink-2">{connectionMeta(c, now)}</div>
          <ul className="m-0 mt-2.5 flex list-none flex-wrap gap-x-[18px] gap-y-1.5 p-0 text-[13.5px]">
            {connectionFacts(c, now).map((f) => (
              <li key={f.text} className={FACT_CLASS[f.tone]}>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5 max-[760px]:col-span-full max-[760px]:justify-start">
          {failing && (
            <Button size="sm" variant="primary" onClick={() => setMode("edit")}>
              Replace token
            </Button>
          )}
          <Button size="sm" onClick={() => a.test.mutate(c.id)} disabled={a.test.isPending && a.test.variables === c.id}>
            {a.test.isPending && a.test.variables === c.id ? "Testing" : "Test"}
          </Button>
          <Button size="sm" onClick={() => setMode(mode === "repos" ? "view" : "repos")} aria-expanded={mode === "repos"}>
            Edit repos
          </Button>
          <Button size="sm" variant="quiet" onClick={() => setMode(mode === "edit" ? "view" : "edit")} aria-expanded={mode === "edit"}>
            Edit
          </Button>
          <Button size="sm" variant="quiet-danger" onClick={() => setMode("remove")}>
            Remove
          </Button>
        </div>
      </div>

      {tested && (
        <div className="mt-3">
          <Note tone={tested.tone === "ok" ? "green" : "red"} role="status">
            {tested.text}
          </Note>
        </div>
      )}
      {a.test.error && a.test.variables === c.id && (
        <div className="mt-3">
          <Note tone="red" role="alert">
            {a.test.error.message}
          </Note>
        </div>
      )}

      {mode === "remove" && (
        <div className="mt-3">
          <Note tone="red">
            Remove {c.label}? Its tokens are deleted from the keyring and its change requests leave the queue.{" "}
            <span className="ml-1 inline-flex gap-1.5">
              <Button size="sm" variant="danger" onClick={() => a.remove.mutate(c.id)} disabled={a.remove.isPending}>
                Remove connection
              </Button>
              <Button size="sm" variant="quiet" onClick={() => setMode("view")}>
                Keep it
              </Button>
            </span>
            {a.remove.error && <div className="mt-1 text-st-red">{a.remove.error.message}</div>}
          </Note>
        </div>
      )}
      {mode === "edit" && <EditForm c={c} onDone={() => setMode("view")} />}
      {mode === "repos" && (
        <div className="mt-4">
          <RepoPicker connection={c} onSaved={() => setMode("view")} />
        </div>
      )}
    </Panel>
  );
}

function EditForm({ c, onDone }: { c: Connection; onDone: () => void }) {
  const { update } = useConnectionActions();
  const [label, setLabel] = useState(c.label);
  const [readToken, setReadToken] = useState("");
  const [writeToken, setWriteToken] = useState("");
  const [removeWrite, setRemoveWrite] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const body = editBody(c, { label, readToken, writeToken, removeWrite });

  function save(e: FormEvent) {
    e.preventDefault();
    if (!body) return onDone();
    setError(null);
    update.run(
      { id: c.id, body },
      {
        onSuccess: onDone,
        onError: (e) => setError(e.message),
      },
    );
    setReadToken("");
    setWriteToken("");
  }

  return (
    <form onSubmit={save} className="mt-4 grid gap-4 border-t border-rule pt-4">
      <div className="grid grid-cols-2 gap-4 max-[980px]:grid-cols-1">
        <Field label="Name">
          <Input value={label} onChange={(e) => setLabel(e.target.value)} />
        </Field>
        <Field label="New read token" help="Leave empty to keep the current one.">
          <Input mono type="password" autoComplete="one-time-code" value={readToken} onChange={(e) => setReadToken(e.target.value)} />
        </Field>
        <Field
          label="New write token"
          help={c.has_write_token ? "Leave empty to keep the current one." : "Add one to let mergewise post comments."}
        >
          <Input
            mono
            type="password"
            autoComplete="one-time-code"
            value={writeToken}
            disabled={removeWrite}
            onChange={(e) => setWriteToken(e.target.value)}
          />
        </Field>
        {c.has_write_token && (
          <label className="flex items-center gap-2 self-end pb-2 text-sm">
            <input type="checkbox" checked={removeWrite} onChange={(e) => setRemoveWrite(e.target.checked)} className="accent-[var(--ink)]" />
            Remove the write token (review only, posts nothing)
          </label>
        )}
      </div>
      {error && (
        <Note tone="red" role="alert">
          {error}
        </Note>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="primary" disabled={!body || update.isPending}>
          Save changes
        </Button>
        <Button variant="quiet" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
