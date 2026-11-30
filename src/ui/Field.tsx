import type { InputHTMLAttributes, ReactNode } from "react";

export const inputClass =
  "h-9 w-full rounded-control border border-rule bg-paper px-[11px] focus:outline-2 focus:outline-offset-[-1px] focus:outline-focus";

export function Field({ label, help, children }: { label: ReactNode; help?: ReactNode; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {help && <small className="text-[13px] text-ink-2">{help}</small>}
    </label>
  );
}

export function Input({ mono = false, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }) {
  return <input className={`${inputClass} ${mono ? "font-mono text-[13px]" : ""} ${className}`} {...rest} />;
}
