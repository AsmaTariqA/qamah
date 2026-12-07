/** The wax seal. Pass `breaking` to play the ~900ms break. */
export function Seal({ size = 56, breaking = false, className = "" }: { size?: number; breaking?: boolean; className?: string }) {
  const blob =
    "M32 4c4 3 8 1 12 4s4 8 8 10 6 6 6 10-2 8 0 12-2 8-6 10-4 6-8 8-8 0-12 2-8 2-12 0-6-4-10-6-6-6-6-10 0-8-2-12 2-8 4-10 4-6 8-8 8-4 10-6 4-4 6-4z";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`block flex-none ${breaking ? "seal-breaking" : ""} ${className}`}
    >
      <defs>
        <clipPath id="seal-left">
          <path d="M0 0 H30 L36 20 L28 34 L34 64 H0 Z" />
        </clipPath>
        <clipPath id="seal-right">
          <path d="M30 0 H64 V64 H34 L28 34 L36 20 Z" />
        </clipPath>
      </defs>
      {(["left", "right"] as const).map((side) => (
        <g key={side} clipPath={`url(#seal-${side})`} className={`seal-${side}`} style={{ transformOrigin: "32px 32px" }}>
          <path d={blob} fill="#841400" />
          <circle cx="32" cy="32" r="13" fill="none" stroke="#FDF0D5" strokeOpacity="0.5" strokeWidth="1.5" />
          <path
            d="M32 24 L34.5 29.5 L40 32 L34.5 34.5 L32 40 L29.5 34.5 L24 32 L29.5 29.5 Z"
            fill="#FDF0D5"
            fillOpacity="0.55"
          />
        </g>
      ))}
    </svg>
  );
}

/** A sealed envelope: paper, flap lines in ink, the seal on the fold. The app's one shadow. */
export function Envelope({ breaking = false, className = "" }: { breaking?: boolean; className?: string }) {
  return (
    <div className={`relative w-full max-w-[320px] ${breaking ? "" : "envelope-shadow"} ${className}`}>
      <svg viewBox="0 0 320 200" className="block w-full" aria-hidden="true">
        <rect x="1" y="1" width="318" height="198" rx="6" fill="#FFFAF0" stroke="rgb(0 48 73 / 0.16)" />
        <path d="M2 4 L160 112 L318 4" fill="none" stroke="rgb(0 48 73 / 0.22)" strokeWidth="1.25" />
        <path d="M2 196 L128 92 M318 196 L192 92" fill="none" stroke="rgb(0 48 73 / 0.12)" strokeWidth="1" />
      </svg>
      <div className="absolute top-[56%] left-1/2 -translate-x-1/2 -translate-y-1/2">
        <Seal size={60} breaking={breaking} />
      </div>
    </div>
  );
}
