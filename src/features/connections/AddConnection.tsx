import { useReducer, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { Button, LinkButton } from "../../ui/Button";
import { Field, Input } from "../../ui/Field";
import { HostBadge } from "../../ui/HostBadge";
import { Note } from "../../ui/Note";
import { Panel } from "../../ui/Panel";
import { addedNote, addReducer, createBody, initAdd } from "./addConnectionModel";
import { hostName } from "./connectionsModel";
import { RepoPicker } from "./RepoPicker";
import { useConnectionActions } from "./useConnections";

const STEPS = ["Host", "Tokens", "Repos"] as const;

export function AddConnection({ onDone }: { onDone: () => void }) {
  const [s, dispatch] = useReducer(addReducer, undefined, initAdd);
  const { create } = useConnectionActions();
  const current = s.step === "host" ? 0 : s.step === "tokens" ? 1 : 2;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (s.step === "host") return dispatch({ type: "next" });
    if (s.step !== "tokens" || !s.readToken.trim()) return;
    dispatch({ type: "submit" });
    create.run(createBody(s), {
      onSuccess: (connection) => dispatch({ type: "created", connection }),
      onError: (error) =>
        dispatch({ type: "failed", error: error instanceof ApiError ? error : new ApiError(0, "error", String(error)) }),
    });
  }

  return (
    <Panel as="section" aria-labelledby="add-h" className="mb-[22px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-4">
        <h2 id="add-h" className="text-[17px] font-[720] tracking-[-0.015em]">
          Add a connection
        </h2>
        <ol className="m-0 flex list-none p-0" aria-label="Steps">
          {STEPS.map((label, i) => (
            <li
              key={label}
              aria-current={i === current ? "step" : undefined}
              className={`flex items-center gap-2 pr-[22px] text-[13.5px] ${i === current ? "font-[650] text-ink" : i < current ? "text-ink-2" : "text-ink-3"}`}
            >
              <span
                className={`grid size-[22px] place-items-center rounded-full text-xs font-bold ${
                  i === current
                    ? "bg-ink text-paper"
                    : i < current
                      ? "bg-ink-2 text-surface"
                      : "shadow-[inset_0_0_0_1.5px_var(--rule)]"
                }`}
              >
                {i < current ? "✓" : i + 1}
              </span>
              <span className="max-[760px]:sr-only">{label}</span>
            </li>
          ))}
        </ol>
      </div>

      {s.step === "repos" ? (
        <div className="grid gap-[18px] p-5">
          <Note tone="green" role="status">
            {addedNote(s.connection)}
          </Note>
          <RepoPicker connection={s.connection} onSaved={onDone} />
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="grid gap-[18px] p-5">
            {s.step === "host" && (
              <>
                <div role="radiogroup" aria-label="Host" className="grid max-w-[520px] grid-cols-2 gap-2.5 max-[760px]:grid-cols-1">
                  {(["github", "gitlab"] as const).map((h) => (
                    <label
                      key={h}
                      className="flex cursor-pointer items-center gap-2.5 rounded-control bg-paper px-3.5 py-3 shadow-[inset_0_0_0_1px_var(--rule)] has-[:checked]:shadow-[inset_0_0_0_2px_var(--ink)]"
                    >
                      <input
                        type="radio"
                        name="host"
                        className="accent-[var(--ink)]"
                        checked={s.host === h}
                        onChange={() => dispatch({ type: "setHost", host: h })}
                      />
                      <HostBadge kind={h} /> {hostName(h)}
                    </label>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-4 max-[980px]:grid-cols-1">
                  <Field label="Address" help={`Change it for ${s.host === "github" ? "GitHub Enterprise" : "a self-hosted GitLab"}.`}>
                    <Input
                      mono
                      type="url"
                      required
                      value={s.baseUrl}
                      onChange={(e) => dispatch({ type: "setField", field: "baseUrl", value: e.target.value })}
                    />
                  </Field>
                  <Field label="Name" help="Only you see it.">
                    <Input
                      required
                      value={s.label}
                      onChange={(e) => dispatch({ type: "setField", field: "label", value: e.target.value })}
                    />
                  </Field>
                </div>
                <details className="text-sm" open={Boolean(s.id)}>
                  <summary className="cursor-pointer text-ink-2">Advanced: connection id</summary>
                  <div className="mt-3 max-w-[360px]">
                    <Field
                      label="Connection id"
                      help="Lowercase letters, digits and dashes, up to 32 characters. Leave empty and mergewise picks one."
                    >
                      <Input
                        mono
                        value={s.id}
                        pattern="[a-z0-9][a-z0-9\-]{0,31}"
                        placeholder="gl-1"
                        onChange={(e) => dispatch({ type: "setField", field: "id", value: e.target.value })}
                      />
                    </Field>
                  </div>
                </details>
              </>
            )}
            {s.step === "tokens" && (
              <>
                <Field
                  label="Read token"
                  help={
                    s.host === "github" ? (
                      <>
                        The reviewer reads code with it. Use a fine-grained token with only these permissions: Pull
                        requests: Read, and Contents: Read.
                      </>
                    ) : (
                      <>The reviewer reads code with it. Use a token with only the read_api and read_repository scopes.</>
                    )
                  }
                >
                  <Input
                    mono
                    type="password"
                    autoComplete="one-time-code"
                    required
                    value={s.readToken}
                    onChange={(e) => dispatch({ type: "setField", field: "readToken", value: e.target.value })}
                  />
                </Field>
                <Field
                  label={
                    <>
                      Write token <span className="font-normal text-ink-3">(optional)</span>
                    </>
                  }
                  help={`Only used to post comments and to approve. Needs ${s.host === "github" ? "Pull requests: Write" : "the api scope"}. Without it, mergewise reviews but posts nothing.`}
                >
                  <Input
                    mono
                    type="password"
                    autoComplete="one-time-code"
                    placeholder="Leave empty to review without posting"
                    value={s.writeToken}
                    onChange={(e) => dispatch({ type: "setField", field: "writeToken", value: e.target.value })}
                  />
                </Field>
                {s.error && (
                  <Note tone="red" role="alert">
                    <b>Not added.</b>{" "}
                    {s.copyable ? <code className="whitespace-pre-wrap break-words">{s.error}</code> : s.error}
                    {s.copyable && (
                      <span className="mt-2 block">
                        <CopyButton text={s.error} />
                      </span>
                    )}
                  </Note>
                )}
              </>
            )}
          </div>
          <div className="flex justify-between gap-2.5 border-t border-rule bg-sunk px-5 py-3.5">
            {s.step === "tokens" ? (
              <Button variant="quiet" onClick={() => dispatch({ type: "back" })}>
                Back
              </Button>
            ) : (
              <LinkButton variant="quiet" href="#connections">
                Cancel
              </LinkButton>
            )}
            <Button type="submit" variant="primary" disabled={s.step === "tokens" && s.submitting}>
              {s.step === "host" ? "Next" : s.submitting ? "Checking token" : "Check token and add"}
            </Button>
          </div>
        </form>
      )}
    </Panel>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="sm"
      onClick={() =>
        void navigator.clipboard?.writeText(text).then(
          () => setCopied(true),
          () => setCopied(false),
        )
      }
    >
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}
