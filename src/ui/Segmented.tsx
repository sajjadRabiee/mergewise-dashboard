export type SegOption<T> = { value: T; label: string };

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 self-start justify-self-start rounded-lg bg-sunk p-[3px]">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="cursor-pointer rounded-[6px] border-0 bg-transparent px-[11px] py-[5px] text-[13.5px] font-[550] text-ink-2 aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-[0_0_0_1px_var(--rule)]"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
