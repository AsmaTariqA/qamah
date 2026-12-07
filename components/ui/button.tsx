import Link from "next/link";
import type { ComponentProps } from "react";

/**
 * Buttons. One `primary` (seal) per screen. `secondary` is a hairline
 * button, `ghost` a quiet one for toolbars, `link` an inline text action
 * with an arrow.
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "link";
export type ButtonSize = "md" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-sans font-medium transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45";

const sizes: Record<ButtonSize, string> = {
  md: "h-11 rounded-[var(--radius-control)] px-5 text-[15px]",
  sm: "h-9 rounded-[var(--radius-control)] px-4 text-[14px]",
};

const variants: Record<ButtonVariant, string> = {
  primary: "bg-seal text-surface hover:bg-seal-deep",
  secondary: "border border-rule bg-surface text-ink hover:border-faint hover:bg-wash",
  ghost: "text-ink hover:bg-wash-strong",
  link: "h-auto px-0 text-ink underline-offset-4 decoration-faint hover:underline active:scale-100",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className = "") {
  const sizing = variant === "link" ? "text-[15px]" : sizes[size];
  return `${base} ${sizing} ${variants[variant]} ${className}`;
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; arrow?: boolean };

export function Button({ variant, size, arrow, className, children, ...props }: ComponentProps<"button"> & Common) {
  return (
    <button type="button" {...props} className={buttonClass(variant, size, className)}>
      {children}
      {arrow && <span aria-hidden="true">→</span>}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  arrow,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & Common) {
  return (
    <Link {...props} className={buttonClass(variant, size, className)}>
      {children}
      {arrow && <span aria-hidden="true">→</span>}
    </Link>
  );
}
