import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./Button";

export type MenuItem = { label: string; onSelect: () => void; disabled?: boolean };

/** A small secondary-actions menu: a "More" button that opens a list of actions. */
export function MoreMenu({ items, label = "More actions" }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener("pointerdown", close);
    addEventListener("keydown", close);
    return () => {
      removeEventListener("pointerdown", close);
      removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative inline-block">
      <Button size="sm" variant="quiet" aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={label} onClick={() => setOpen((o) => !o)}>
        More
      </Button>
      {open && (
        <div
          id={id}
          role="menu"
          className="absolute right-0 z-10 mt-1 min-w-[160px] rounded-control bg-surface p-1 text-left shadow-[0_0_0_1px_var(--rule),0_6px_20px_color-mix(in_srgb,var(--ink)_12%,transparent)]"
        >
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              disabled={it.disabled}
              onClick={() => {
                setOpen(false);
                it.onSelect();
              }}
              className="block w-full cursor-pointer rounded-[4px] border-0 bg-transparent px-2.5 py-1.5 text-left text-[13.5px] hover:bg-sunk disabled:cursor-not-allowed disabled:opacity-45"
            >
              {it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
