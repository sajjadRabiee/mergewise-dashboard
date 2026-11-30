import type { HTMLAttributes, ReactNode } from "react";

export function Panel({ className = "", ...rest }: HTMLAttributes<HTMLElement> & { as?: "div" | "section" | "article" }) {
  const { as: Tag = "div", ...props } = rest as { as?: "div" | "section" | "article" } & HTMLAttributes<HTMLElement>;
  return <Tag className={`rounded-panel bg-surface shadow-[inset_0_0_0_1px_var(--rule)] ${className}`} {...props} />;
}

export function PanelHead({ title, children, id }: { title: string; children?: ReactNode; id?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-[18px] pt-3.5 pb-2.5">
      <h2 id={id} className="text-[15.5px] font-bold tracking-[-0.01em]">
        {title}
      </h2>
      {children && <div className="text-[13.5px] text-ink-2">{children}</div>}
    </div>
  );
}

export function PageHead({ title, intro, children }: { title: string; intro?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-[22px] flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[28px] font-[750] leading-[1.15] tracking-[-0.03em]">{title}</h1>
        {intro && <p className="mt-1 max-w-[64ch] text-ink-2">{intro}</p>}
      </div>
      {children}
    </div>
  );
}
