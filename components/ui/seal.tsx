import { cn } from "@/lib/utils";

/**
 * The wax seal: a clean disc in seal red with a pressed ring and a Q.
 * Pass `breaking` to play the ~900ms break (the two halves fall apart).
 */
export function Seal({ size = 56, breaking = false, className = "" }: { size?: number; breaking?: boolean; className?: string }) {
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
          <circle cx="32" cy="32" r="29" fill="#841400" />
          <circle cx="32" cy="32" r="29" fill="none" stroke="#6C1000" strokeWidth="2" />
          <circle cx="32" cy="32" r="21" fill="none" stroke="#FDF0D5" strokeOpacity="0.35" strokeWidth="1.25" />
          <text
            x="32"
            y="33"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#FDF0D5"
            fillOpacity="0.9"
            style={{ font: "600 22px var(--font-poppins), sans-serif", letterSpacing: "-0.04em" }}
          >
            Q
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * A sealed envelope, drawn flat: an ink body, the closed flap a shade lighter,
 * the fold lines as hairlines, and the seal on the flap's point.
 * The app's one shadow sits under it.
 */
export function Envelope({ breaking = false, className = "" }: { breaking?: boolean; className?: string }) {
  return (
    <div className={cn("relative w-full max-w-[320px]", !breaking && "envelope-shadow", className)}>
      <svg viewBox="0 0 320 208" className="block w-full" aria-hidden="true">
        <rect x="0" y="0" width="320" height="208" rx="14" fill="#003049" />
        {/* the lower folds */}
        <path d="M0 208 L132 104 M320 208 L188 104" stroke="#FDF0D5" strokeOpacity="0.12" strokeWidth="1.25" fill="none" />
        {/* the closed flap */}
        <path d="M14 0 H306 Q320 0 320 14 L172 118 Q160 126 148 118 L0 14 Q0 0 14 0 Z" fill="#0B3D57" />
        <path d="M0 14 L148 118 Q160 126 172 118 L320 14" stroke="#FDF0D5" strokeOpacity="0.18" strokeWidth="1.25" fill="none" />
      </svg>
      <div className="absolute top-[57%] left-1/2 -translate-x-1/2 -translate-y-1/2">
        <Seal size={58} breaking={breaking} />
      </div>
    </div>
  );
}
