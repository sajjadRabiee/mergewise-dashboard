import { useState, type ReactNode } from "react";
import { useApi } from "../../api/ApiProvider";
import type { SettingsUpdate } from "../../api/types";
import { LoadError } from "../../app/LoadError";
import { useServiceActions, useServiceState } from "../../app/useService";
import type { ThemeChoice } from "../../lib/theme";
import { Button } from "../../ui/Button";
import { Input } from "../../ui/Field";
import { Note } from "../../ui/Note";
import { PageHead, Panel, PanelHead } from "../../ui/Panel";
import { Segmented } from "../../ui/Segmented";
import { SETTLE_OPTIONS, TICK_OPTIONS, timingForm, uptime } from "./settingsModel";
import { useSettings } from "./useSettings";

function Row({ label, help, children }: { label: string; help?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-[18px] border-t border-rule px-[18px] py-4 max-[980px]:grid-cols-[minmax(0,1fr)] max-[980px]:gap-2">
      <div className="font-semibold">
        {label}
        {help && <small className="mt-0.5 block text-[13px] font-normal text-ink-2">{help}</small>}
      </div>
      <div>{children}</div>
    </div>
  );
}

export function SettingsView() {
  return (
    <section aria-labelledby="h-settings">
      <PageHead title="Settings" intro="Review timing applies to every connection." />
      <div className="grid max-w-[820px] gap-[18px]">
        <Timing />
        <Service />
        <Dashboard />
      </div>
    </section>
  );
}

function Timing() {
  const { settings, save } = useSettings();
  const [draft, setDraft] = useState<SettingsUpdate | null>(null);
  if (!settings.data) {
    return settings.error ? <LoadError error={settings.error} /> : <Panel className="p-[18px] text-ink-2">Loading settings</Panel>;
  }
  const saved = settings.data;
  const value = draft ?? { tick_s: saved.tick_s, settle_s: saved.settle_s };
  const f = timingForm(saved, value);
  return (
    <Panel>
      <PanelHead title="Review timing" />
      <Row label="Check the hosts every" help="How often mergewise asks for new requests.">
        <Segmented label="Check interval" options={TICK_OPTIONS} value={value.tick_s} onChange={(v) => setDraft({ ...value, tick_s: v })} />
      </Row>
      <Row label="Wait after a push" help="So a burst of pushes is reviewed once.">
        <Segmented label="Settle time" options={SETTLE_OPTIONS} value={value.settle_s} onChange={(v) => setDraft({ ...value, settle_s: v })} />
      </Row>
      <Row
        label="Review time limit"
        help={
          <>
            Set in <code>config.toml</code>.
          </>
        }
      >
        {f.limit}
      </Row>
      <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-[18px] rounded-b-panel border-t border-rule bg-paper px-[18px] py-4 max-[980px]:grid-cols-[minmax(0,1fr)]">
        <div />
        <div className="grid gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" disabled={!f.dirty || save.isPending} onClick={() => save.mutate(f.body, { onSuccess: () => setDraft(null) })}>
              Save timing
            </Button>
            <span className="text-[13px] text-ink-3" aria-live="polite">
              {save.isSuccess && !f.dirty ? "Saved." : f.dirty ? "Not saved yet." : "Both values are saved together."}
            </span>
          </div>
          {save.error && (
            <Note tone="red" role="alert">
              {save.error.message}
            </Note>
          )}
        </div>
      </div>
    </Panel>
  );
}

function Service() {
  const { data: state } = useServiceState();
  const { health } = useSettings();
  const { pause, resume } = useServiceActions();
  const [reason, setReason] = useState("");
  const paused = state?.service.paused;
  return (
    <Panel>
      <PanelHead title="Service" />
      <Row label={paused ? "Reviews are paused" : "Pause reviews"} help={paused ? state?.service.pause_reason ?? undefined : "A review already running finishes."}>
        <div className="flex flex-wrap gap-2">
          {paused ? (
            <Button onClick={() => resume.mutate()} disabled={resume.isPending}>
              Resume
            </Button>
          ) : (
            <>
              <Input className="max-w-[280px]" placeholder="Reason (optional)" aria-label="Pause reason" value={reason} onChange={(e) => setReason(e.target.value)} />
              <Button onClick={() => pause.mutate(reason.trim() || undefined, { onSuccess: () => setReason("") })} disabled={pause.isPending}>
                Pause
              </Button>
            </>
          )}
        </div>
      </Row>
      <Row label="Service version">
        <span className="text-ink-2">{health.data ? uptime(health.data) : health.error ? "Unavailable" : "Loading"}</span>
      </Row>
    </Panel>
  );
}

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function Dashboard() {
  const { auth, forget, theme, setTheme } = useApi();
  return (
    <Panel>
      <PanelHead title="This dashboard" />
      <Row label="Theme">
        <Segmented label="Theme" options={THEMES} value={theme} onChange={setTheme} />
      </Row>
      <Row label="Service address">
        <code>{auth.baseUrl || location.origin}</code>
      </Row>
      <Row label="API token" help="Kept in this browser only.">
        <Button variant="danger" onClick={forget}>
          Forget token
        </Button>
      </Row>
    </Panel>
  );
}
