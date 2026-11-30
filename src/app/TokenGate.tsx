import { useState, type FormEvent } from "react";
import type { Auth } from "../api/auth";
import { ApiError, call, createApi, normalizeBaseUrl } from "../api/client";
import { Button } from "../ui/Button";
import { Field, Input } from "../ui/Field";
import { Note } from "../ui/Note";
import { Panel } from "../ui/Panel";
import { connectionBanner, UNAUTHORIZED_MESSAGE } from "./shellModel";

export function TokenGate({
  message,
  onSaved,
  fetchImpl,
}: {
  message: string | null;
  onSaved: (a: Auth) => void;
  fetchImpl?: typeof fetch;
}) {
  const [baseUrl, setBaseUrl] = useState("");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(message);

  async function connect(e: FormEvent) {
    e.preventDefault();
    const auth = { baseUrl: normalizeBaseUrl(baseUrl), token: token.trim() };
    if (!auth.token) return setError("Paste the API token first.");
    setBusy(true);
    setError(null);
    try {
      await call(createApi(auth, fetchImpl).GET("/state"));
      onSaved(auth);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? UNAUTHORIZED_MESSAGE
          : (connectionBanner(err, auth.baseUrl) ?? (err instanceof Error ? err.message : String(err))),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen px-4 pt-[10vh] pb-10">
      <div className="mx-auto grid max-w-[520px] gap-5">
        <div className="text-[21px] font-extrabold tracking-[-0.035em]">
          merge<span className="font-medium text-ink-3">wise</span>
        </div>
        <h1 className="text-[30px] font-[760] leading-[1.15] tracking-[-0.03em]">Connect to your mergewise service</h1>
        <p className="text-ink-2">
          The dashboard needs the API token the service wrote when it first started. It stays in this browser and is
          sent only to the service below.
        </p>
        <Panel>
          <form className="grid gap-4 p-5" onSubmit={connect}>
            <Field label="Service address" help="Leave empty when the service serves this dashboard, or in development.">
              <Input
                mono
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder={location.origin}
                autoComplete="url"
              />
            </Field>
            <Field
              label="API token"
              help={
                <>
                  Print it with <code>cat ~/.config/mergewise/api-token</code> (or <code>$MERGEWISE_HOME/api-token</code>{" "}
                  if you set <code>MERGEWISE_HOME</code>).
                </>
              }
            >
              <Input
                mono
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste the token"
                autoComplete="off"
                autoFocus
              />
            </Field>
            {error && (
              <Note tone="red" role="alert">
                {error}
              </Note>
            )}
            <div>
              <Button variant="primary" type="submit" disabled={busy}>
                {busy ? "Connecting" : "Connect"}
              </Button>
            </div>
          </form>
        </Panel>
        <p className="text-[13px] text-ink-3">
          Service not running? Start it with <code>mergewise serve</code>.
        </p>
      </div>
    </main>
  );
}
