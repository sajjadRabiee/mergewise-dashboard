import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from "react";

type Variant = "default" | "primary" | "quiet" | "danger" | "quiet-danger";
type Size = "md" | "sm";

const base =
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-control border font-[550] no-underline cursor-pointer disabled:cursor-not-allowed disabled:opacity-45";
const variants: Record<Variant, string> = {
  default: "border-rule bg-surface hover:border-ink-3",
  primary: "border-ink bg-ink text-paper hover:opacity-90",
  quiet: "border-transparent bg-transparent text-ink-2 hover:bg-sunk hover:text-ink",
  danger: "border-rule bg-surface text-st-red hover:border-ink-3",
  "quiet-danger": "border-transparent bg-transparent text-st-red hover:bg-sunk",
};
const sizes: Record<Size, string> = { md: "h-8 px-3 text-sm", sm: "h-7 px-2.5 text-[13px]" };

export const buttonClass = (variant: Variant = "default", size: Size = "md") => `${base} ${variants[variant]} ${sizes[size]}`;

export function Button({
  variant,
  size,
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...rest} />;
}

export function LinkButton({
  variant,
  size,
  className = "",
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size }) {
  return <a className={`${buttonClass(variant, size)} ${className}`} {...rest} />;
}
