import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * Buttons, built the shadcn/ui way (cva + Slot) on Qamah's palette.
 * Rounded 12px blocks of flat colour, set in DM Sans. Pressing one squashes
 * it; its arrow springs forward on hover.
 *
 * - `primary`: the screen's one main action. Maroon on the night page and on
 *   parchment, parchment on a maroon block. Uses the diagonal text-reveal
 *   (`.q-reveal`, adapted from Uiverse.io by doniaskima, MIT; see globals.css).
 * - `default`: solid parchment, a strong action that isn't the screen's one. Same reveal.
 * - `secondary` / `outline`: parchment on the page, night on a parchment card. Colour sweep.
 * - `ghost`: quiet, for toolbars and "Back".
 * - `link`: inline words.
 * - `destructive`: underlined words, only where something is deleted.
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl font-label font-semibold outline-none transition-[color,transform] duration-200 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 active:translate-y-0 active:scale-x-[1.06] active:scale-y-[0.88] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "q-reveal bg-[var(--action-bg)] text-[var(--action-fg)] [--sweep:var(--action-sweep)] [--sweep-fg:var(--action-sweep-fg)]",
        default: "q-reveal bg-parchment text-night [--sweep:var(--color-maroon)] [--sweep-fg:var(--color-parchment)]",
        secondary: "sweep bg-[var(--quiet-bg)] text-[var(--quiet-fg)] [--sweep:var(--quiet-sweep)] [--sweep-fg:var(--quiet-sweep-fg)]",
        outline: "sweep bg-[var(--quiet-bg)] text-[var(--quiet-fg)] [--sweep:var(--quiet-sweep)] [--sweep-fg:var(--quiet-sweep-fg)]",
        ghost: "sweep text-ink [--sweep:var(--wash-strong)]",
        link: "draw-line h-auto px-0 pb-0.5 text-ink hover:translate-y-0 active:scale-100",
        destructive: "bg-transparent px-0 text-ink underline decoration-2 underline-offset-[6px]",
      },
      size: {
        default: "h-12 px-6 text-[15px]",
        md: "h-12 px-6 text-[15px]",
        sm: "h-11 px-4 text-[14px]",
        lg: "h-14 px-8 text-[16px]",
        icon: "size-11",
      },
    },
    compoundVariants: [{ variant: "link", className: "h-auto px-0" }],
    defaultVariants: { variant: "secondary", size: "default" },
  },
);

type Variants = VariantProps<typeof buttonVariants>;
export type ButtonVariant = NonNullable<Variants["variant"]>;
export type ButtonSize = NonNullable<Variants["size"]>;

/** Class string for elements that can't be a Button (a third-party sign-in button, say). */
export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "default", className = "") {
  return cn(buttonVariants({ variant, size }), className);
}

type Common = Variants & { arrow?: boolean };

function Arrow() {
  return (
    <span aria-hidden="true" className="arrow-spring">
      →
    </span>
  );
}

/** Revealing variants wrap their words so they can drop out and come back in. */
function Label({ variant, arrow, children }: { variant: Variants["variant"]; arrow?: boolean; children: ReactNode }) {
  if (variant === "primary" || variant === "default") {
    return (
      <span className="q-reveal-clip">
        <span className="q-reveal-text">
          {children}
          {arrow && <Arrow />}
        </span>
      </span>
    );
  }
  return (
    <>
      {children}
      {arrow && <Arrow />}
    </>
  );
}

export function Button({
  variant,
  size,
  arrow,
  asChild = false,
  className,
  children,
  type = "button",
  ...props
}: ComponentProps<"button"> & Common & { asChild?: boolean }) {
  if (asChild) {
    return (
      <Slot.Root data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      data-slot="button"
      type={type}
      {...props}
      className={cn("group/button", buttonVariants({ variant, size }), className)}
    >
      <Label variant={variant} arrow={arrow}>
        {children}
      </Label>
    </button>
  );
}

export function ButtonLink({ variant, size, arrow, className, children, ...props }: ComponentProps<typeof Link> & Common) {
  return (
    <Link {...props} className={cn("group/button", buttonVariants({ variant, size }), className)}>
      <Label variant={variant} arrow={arrow}>
        {children}
      </Label>
    </Link>
  );
}
