import { useEffect, useRef } from "react";
import { SHORTCUTS } from "../lib/useShortcuts";
import { Button } from "../ui/Button";

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal?.();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="sc-h"
      className="m-auto w-[min(420px,calc(100vw-32px))] rounded-panel border-0 bg-surface p-5 text-ink shadow-[0_0_0_1px_var(--rule)] backdrop:bg-black/30"
    >
      <h2 id="sc-h" className="mb-3 text-[17px] font-bold">
        Keyboard shortcuts
      </h2>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {SHORTCUTS.map((s) => (
          <div key={s.keys} className="contents">
            <dt>
              {s.keys.split(" ").map((k, i) => (
                <kbd key={i} className="kbd mr-1">
                  {k}
                </kbd>
              ))}
            </dt>
            <dd className="m-0 text-ink-2">{s.does}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">
        <Button onClick={onClose}>Close</Button>
      </div>
    </dialog>
  );
}
