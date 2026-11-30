import type { Rail } from "./overviewModel";

const toneVar = (t: "slate" | "blue") => `var(--st-${t})`;

export function SettleRail({ rail, settleText }: { rail: Rail; settleText: string }) {
  return (
    <div className="px-6 pt-1.5 pb-[22px] max-[760px]:px-4">
      <div className="relative mt-2 h-[104px] overflow-hidden" role="img" aria-label={describe(rail)}>
        <div className="absolute inset-x-0 top-[66px] h-0.5 bg-rule" />
        <div className="absolute top-[44px] left-0 h-[46px] w-0.5 bg-mark">
          <span className="absolute -top-5 -left-0.5 rounded-[3px] bg-mark px-[5px] text-xs font-bold text-mark-ink">now</span>
        </div>
        {rail.checks.map((c) => (
          <div
            key={c.at}
            className={`absolute top-[54px] h-[26px] ${c.next ? "w-0.5 bg-ink" : "w-px bg-ink-3"}`}
            style={{ left: `${c.pct}%` }}
          >
            <span
              className={`absolute top-[30px] left-1/2 -translate-x-1/2 whitespace-nowrap text-xs tabular-nums ${c.next ? "font-[650] text-ink" : "text-ink-3"}`}
            >
              {c.next ? `next check ${c.at}` : c.at}
            </span>
          </div>
        ))}
        {rail.items.map((i) => (
          <div key={i.ref}>
            {i.pickupPct !== null && i.pickupPct > i.pct && (
              <div
                className="absolute top-[65px] h-1 rounded-sm"
                style={{
                  left: `${i.pct}%`,
                  width: `${i.pickupPct - i.pct}%`,
                  background: `color-mix(in srgb, ${toneVar(i.tone)} 45%, transparent)`,
                }}
              />
            )}
            <div
              className="absolute top-0 grid justify-items-center gap-1"
              style={{ left: `${i.pct}%`, transform: `translateX(${i.pct < 8 ? "-10%" : i.pct > 85 ? "-90%" : "-50%"})` }}
            >
              <span className="whitespace-nowrap rounded-[5px] bg-surface px-[7px] py-0.5 text-[12.5px] shadow-[inset_0_0_0_1px_var(--rule)]">
                <span className="font-mono text-[13px]">{i.display}</span> {i.label}
              </span>
              <span className="h-[22px] w-0 border-l-[1.5px] border-dashed" style={{ borderColor: toneVar(i.tone) }} />
              <span
                className="-mt-0.5 size-[11px] rounded-full bg-surface"
                style={{ boxShadow: `inset 0 0 0 2.5px ${toneVar(i.tone)}` }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="mt-1 text-[13px] text-ink-3">
        A change request is reviewed at the first check after it settles: {settleText} after its newest push.
        {rail.later > 0 && ` ${rail.later} more settle${rail.later === 1 ? "s" : ""} later.`}
      </p>
    </div>
  );
}

function describe(r: Rail): string {
  const checks = r.checks.map((c) => c.at).join(", ");
  const items = r.items.map((i) => `${i.display} ${i.label}`).join("; ");
  return `Checks at ${checks || "none (paused)"}. ${items || "Nothing settling."}`;
}
