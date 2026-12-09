/**
 * Five small line icons, one for each step of preparing. They are drawn for
 * Qamah: a crescent around a dot (an intention), a clock with a gap (the days
 * you really have), three stacked goals, a sun and moon over a line (the
 * daily plan) and an envelope (the letter). currentColor, 1.6px strokes.
 */
import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Base({ size = 28, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function IntentionIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M21 5.5A11 11 0 1 0 26.5 21 8.5 8.5 0 0 1 21 5.5Z" />
      <circle cx="16" cy="16" r="2.2" fill="currentColor" stroke="none" />
    </Base>
  );
}

export function DaysIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M26.5 16A10.5 10.5 0 1 1 16 5.5" />
      <path d="M16 10v6l4 2.5" />
      <path d="M21 5.5h5.5V11" />
    </Base>
  );
}

export function GoalsIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="6" y="6" width="20" height="5" rx="2.5" />
      <rect x="6" y="13.5" width="14" height="5" rx="2.5" />
      <rect x="6" y="21" width="9" height="5" rx="2.5" />
    </Base>
  );
}

export function PlanIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 22h24" />
      <circle cx="11" cy="15" r="3.5" />
      <path d="M11 7.5v1.5M5.5 15H4M18 15h-1.5M7 11l-1-1M15 11l1-1" />
      <path d="M24.5 9.5a4 4 0 1 0 2.5 6 3.2 3.2 0 0 1-2.5-6Z" />
      <path d="M8 26.5h16" />
    </Base>
  );
}

export function LetterIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="4.5" y="8" width="23" height="16" rx="2.5" />
      <path d="m5 9 11 8.5L27 9" />
      <circle cx="16" cy="17.5" r="2" fill="currentColor" stroke="none" />
    </Base>
  );
}

export const STEP_ICONS = [IntentionIcon, DaysIcon, GoalsIcon, PlanIcon, LetterIcon];
