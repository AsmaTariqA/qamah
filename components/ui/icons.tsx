/*
 * The few icons Qamah needs, drawn inline: 18px, 1.5px ink stroke, no fills.
 * No icon library.
 */

type IconProps = { className?: string };

function Svg({ children, className = "" }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`flex-none ${className}`}
    >
      {children}
    </svg>
  );
}

/** Today: a stamp. */
export function IconToday(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="9" cy="9" r="6.25" />
      <path d="M2.75 9a6.25 6.25 0 0 0 6.25 6.25V2.75A6.25 6.25 0 0 0 2.75 9Z" fill="currentColor" stroke="none" />
    </Svg>
  );
}

/** Plan: ruled lines. */
export function IconPlan(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M3 4.5h12M3 9h12M3 13.5h7" />
    </Svg>
  );
}

/** Letters: an envelope. */
export function IconLetter(p: IconProps) {
  return (
    <Svg {...p}>
      <rect x="2.25" y="4" width="13.5" height="10" rx="1.5" />
      <path d="m2.75 4.75 6.25 4.75 6.25-4.75" />
    </Svg>
  );
}

/** Reflect: an open book. */
export function IconReflect(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M9 5c-1.5-1.2-3.5-1.5-6-1.25v10c2.5-.25 4.5.05 6 1.25 1.5-1.2 3.5-1.5 6-1.25v-10C12.5 3.5 10.5 3.8 9 5Z" />
      <path d="M9 5v10" />
    </Svg>
  );
}

/** Shawwal: a crescent. */
export function IconMoon(p: IconProps) {
  return (
    <Svg {...p}>
      <path d="M13.5 11.6A5.75 5.75 0 0 1 6.4 4.5a5.75 5.75 0 1 0 7.1 7.1Z" />
    </Svg>
  );
}

/** Account: a person, drawn plainly. */
export function IconAccount(p: IconProps) {
  return (
    <Svg {...p}>
      <circle cx="9" cy="6.25" r="2.75" />
      <path d="M3.75 15c.6-2.6 2.7-4.25 5.25-4.25S13.65 12.4 14.25 15" />
    </Svg>
  );
}
