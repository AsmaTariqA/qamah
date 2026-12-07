"use client";

import type { ComponentProps, ReactNode } from "react";

const control =
  "w-full rounded-[var(--radius-control)] border border-rule bg-surface px-3.5 text-ink placeholder:text-faint transition-[border-color,box-shadow] duration-150 hover:border-faint focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10";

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
      {hint && <span className="t-ui text-muted">{hint}</span>}
    </label>
  );
}

/** Serif for personal writing (goals, letters, reflections); sans for everything else. */
export function Input({ personal = false, className = "", ...props }: ComponentProps<"input"> & { personal?: boolean }) {
  return (
    <input
      {...props}
      className={`${control} h-11 ${personal ? "font-serif text-[18px]" : "text-[15px]"} ${className}`}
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
      className={`${control} min-h-32 resize-y py-3 leading-relaxed ${personal ? "font-serif text-[18px]" : "text-[15px]"} ${className}`}
    />
  );
}

export function Select({ className = "", ...props }: ComponentProps<"select">) {
  return <select {...props} className={`${control} h-11 text-[15px] ${className}`} />;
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
              className={`h-10 rounded-[var(--radius-control)] border px-4 text-[14px] transition-colors duration-150 ${
                on ? "border-ink bg-ink text-surface" : "border-rule bg-surface text-ink hover:border-faint"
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
      className={`flex w-full items-start gap-3 rounded-[var(--radius-control)] border px-4 py-3 text-left transition-colors duration-150 disabled:opacity-45 ${
        checked ? "border-ink bg-wash" : "border-rule bg-surface hover:border-faint"
      }`}
    >
      <span
        aria-hidden="true"
        className={`mt-0.5 flex size-[18px] flex-none items-center justify-center rounded-[5px] border ${
          checked ? "border-ink bg-ink" : "border-faint"
        }`}
      >
        {checked && (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6.2 5 8.5l4.5-5" stroke="#FFFAF0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="flex flex-col gap-0.5">
        <span className="t-ui font-medium">{children}</span>
        {description && <span className="t-ui text-muted">{description}</span>}
      </span>
    </button>
  );
}
