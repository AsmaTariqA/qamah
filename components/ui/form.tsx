"use client";

import type { ComponentProps, ReactNode } from "react";

const control =
  "w-full rounded-none border-0 border-b-2 border-rule text-ink placeholder:text-faint transition-[border-color] duration-200 hover:border-faint focus:border-ink focus:outline-none";

/** A labelled control. Labels sit above, hints below. */
export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`flex flex-col gap-2 ${className}`}>
      <span className="t-ui font-medium">{label}</span>
      {children}
      {hint && <span className="t-ui text-muted-foreground">{hint}</span>}
    </label>
  );
}

/** Personal writing (goals, letters, reflections) is set larger; everything else at UI size. */
export function Input({ personal = false, className = "", ...props }: ComponentProps<"input"> & { personal?: boolean }) {
  return (
    <input
      {...props}
      className={`${control} h-12 bg-transparent px-0 ${personal ? "text-[19px]" : "text-[15px]"} ${className}`}
    />
  );
}

export function Textarea({
  personal = false,
  className = "",
  ...props
}: ComponentProps<"textarea"> & { personal?: boolean }) {
  return (
    <textarea
      {...props}
      className={`min-h-32 w-full resize-y rounded-2xl border-2 border-transparent bg-wash px-4 py-3 leading-relaxed text-ink transition-[border-color] duration-200 placeholder:text-faint hover:border-rule focus:border-ink focus:outline-none ${personal ? "text-[19px]" : "text-[15px]"} ${className}`}
    />
  );
}

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block">
      <select
        {...props}
        className={`${control} h-12 cursor-pointer appearance-none bg-transparent px-0 pr-8 text-[15px] [&>option]:bg-parchment [&>option]:text-night ${className}`}
      />
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        className="pointer-events-none absolute top-1/2 right-1 -translate-y-1/2 text-ink"
      >
        <path d="m2 4.5 4 4 4-4" stroke="currentColor" strokeWidth="2" />
      </svg>
    </span>
  );
}

/** A segmented single choice. */
export function ChoiceGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="t-ui font-medium">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`min-h-11 rounded-xl px-5 font-label text-[14px] font-semibold transition-transform duration-200 hover:-translate-y-0.5 active:scale-x-[1.06] active:scale-y-[0.88] ${
                on
                  ? "bg-[var(--chosen-bg)] text-[var(--chosen-fg)] [animation:squash-pop_460ms_var(--ease-out-soft)]"
                  : "sweep bg-[var(--quiet-bg)] text-[var(--quiet-fg)] [--sweep:var(--quiet-sweep)] [--sweep-fg:var(--quiet-sweep-fg)]"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A toggle that reads like a checkbox row. */
export function Toggle({
  checked,
  onChange,
  children,
  disabled,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  disabled?: boolean;
  description?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-start gap-3 rounded-xl px-4 py-3.5 text-left transition-[background-color,transform] duration-200 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 active:scale-x-[1.02] active:scale-y-[0.94] disabled:pointer-events-none disabled:opacity-50 ${
        checked ? "bg-wash-strong" : "bg-wash hover:bg-wash-strong"
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex size-[18px] flex-none items-center justify-center rounded-[5px] border-2 ${
          checked
            ? "border-[var(--chosen-bg)] bg-[var(--chosen-bg)] text-[var(--chosen-fg)] [animation:squash-pop_460ms_var(--ease-out-soft)]"
            : "border-faint"
        }`}
      >
        {checked && (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6.2 5 8.5l4.5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="t-ui font-medium">{children}</span>
        {description && <span className="t-ui text-muted-foreground">{description}</span>}
      </span>
    </button>
  );
}
