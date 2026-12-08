import Link from "next/link";
import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

/**
 * Buttons, built the shadcn/ui way (cva + Slot) on Qamah's palette.
 * Set in Poppins, as pills, so an action never looks like a card or a field.
 *
 * - `primary`: seal red. At most one per screen.
 * - `default`: solid ink, for a strong action that isn't the screen's one.
 * - `secondary` / `outline`: hairline on the lighter surface.
 * - `ghost`: quiet, for toolbars and "Back".
 * - `link`: inline words.
 * - `destructive`: seal outline, only where something is deleted.
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-label font-medium tracking-[0.005em] outline-none transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-out-soft)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-paper active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-seal text-surface hover:bg-seal-deep",
        default: "bg-ink text-paper hover:bg-ink-soft",
        secondary: "border border-input bg-surface text-ink hover:border-ink/40 hover:bg-wash",
        outline: "border border-input bg-surface text-ink hover:border-ink/40 hover:bg-wash",
        ghost: "text-ink hover:bg-wash-strong",
        link: "h-auto rounded-none px-0 text-ink underline decoration-faint underline-offset-[5px] hover:decoration-ink active:scale-100",
        destructive: "border border-seal/50 bg-surface text-seal hover:border-seal hover:bg-seal/5",
      },
      size: {
        default: "h-11 px-5 text-[14.5px]",
        md: "h-11 px-5 text-[14.5px]",
        sm: "h-9 px-4 text-[13.5px]",
        lg: "h-12 px-7 text-[15px]",
        icon: "size-10",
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
    <span aria-hidden="true" className="transition-transform duration-150 group-hover/button:translate-x-0.5">
      →
    </span>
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
      {children}
      {arrow && <Arrow />}
    </button>
  );
}

export function ButtonLink({ variant, size, arrow, className, children, ...props }: ComponentProps<typeof Link> & Common) {
  return (
    <Link {...props} className={cn("group/button", buttonVariants({ variant, size }), className)}>
      {children}
      {arrow && <Arrow />}
    </Link>
  );
}
