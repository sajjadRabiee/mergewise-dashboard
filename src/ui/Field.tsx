import { cloneElement, useId, type InputHTMLAttributes, type ReactElement, type ReactNode } from "react";

export const inputClass =
  "h-9 w-full rounded-control border border-rule bg-paper px-[11px] focus:outline-2 focus:outline-offset-[-1px] focus:outline-focus";

/** A labelled control. The label names the control; the help text describes it. */
export function Field({
  label,
  help,
  children,
}: {
  label: ReactNode;
  help?: ReactNode;
  children: ReactElement<{ id?: string; "aria-describedby"?: string }>;
}) {
  const id = useId();
  const helpId = `${id}-help`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {cloneElement(children, { id, "aria-describedby": help ? helpId : undefined })}
      {help && (
        <small id={helpId} className="text-[13px] text-ink-2">
          {help}
        </small>
      )}
    </div>
  );
}

export function Input({ mono = false, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { mono?: boolean }) {
  return <input className={`${inputClass} ${mono ? "font-mono text-[13px]" : ""} ${className}`} {...rest} />;
}
