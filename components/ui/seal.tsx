import { cn } from "@/lib/utils";

/**
 * The wax seal: a flat maroon disc with a pressed night ring and a Q.
 * Pass `breaking` to play the ~900ms break: it squeezes, then the two
 * halves fly apart on arcs.
 */
export function Seal({ size = 56, breaking = false, className = "" }: { size?: number; breaking?: boolean; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      overflow="visible"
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
          <circle cx="32" cy="32" r="30" fill="#390000" />
          <circle cx="32" cy="32" r="22" fill="none" stroke="#03060F" strokeWidth="4" />
          <text
            x="32"
            y="33"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#D8D5B0"
            style={{ font: "600 24px var(--font-dm-sans), ui-sans-serif, sans-serif" }}
          >
            Q
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * A sealed envelope you can read at a glance: a back panel with a letter
 * tucked inside, a front pocket folded from three triangles, and a top
 * flap closed over it with the wax seal on its point. Pass `breaking` to
 * open it in order: the seal breaks, the flap swings up and back, and the
 * letter slides out (~900ms in all).
 */
export function Envelope({
  breaking = false,
  message,
  className = "",
}: {
  breaking?: boolean;
  /** A short line written on the letter, shown as it slides out. */
  message?: string;
  className?: string;
}) {
  return (
    <div className={cn("envelope relative w-full max-w-[320px]", breaking && "envelope-open", className)}>
      <svg viewBox="0 -70 320 290" className="block w-full overflow-visible" aria-hidden="true">
        {/* Back panel and the inside of the envelope */}
        <rect x="0" y="0" width="320" height="210" rx="14" fill="#B9B386" />
        {/* The flap once open, standing up behind the letter */}
        <path
          className="envelope-flap-back"
          d="M8 2 Q0 0 6 8 L148 124 Q160 134 172 124 L314 8 Q320 0 312 2 Z"
          fill="#C4BE92"
        />
        {/* The letter inside */}
        <g className="envelope-letter">
          <rect x="22" y="14" width="276" height="180" rx="10" fill="#F4F1DC" />
          {message ? (
            <foreignObject x="40" y="28" width="240" height="90">
              <p style={{ margin: 0, font: "500 15px/1.4 var(--font-dm-sans), sans-serif", color: "#03060F" }}>{message}</p>
            </foreignObject>
          ) : (
            <>
              <rect x="46" y="44" width="150" height="7" rx="3.5" fill="#03060F" fillOpacity="0.18" />
              <rect x="46" y="64" width="226" height="7" rx="3.5" fill="#03060F" fillOpacity="0.12" />
              <rect x="46" y="84" width="200" height="7" rx="3.5" fill="#03060F" fillOpacity="0.12" />
            </>
          )}
        </g>
        {/* Front pocket: left, right and bottom folds */}
        <path d="M0 14 Q0 0 12 8 L160 120 L12 206 Q0 210 0 196 Z" fill="#CFC9A0" />
        <path d="M320 14 Q320 0 308 8 L160 120 L308 206 Q320 210 320 196 Z" fill="#CFC9A0" />
        <path d="M14 210 Q0 210 10 202 L152 112 Q160 106 168 112 L310 202 Q320 210 306 210 Z" fill="#E4DFB8" />
        {/* Top flap, hinged on the top edge */}
        <g className="envelope-flap">
          <path d="M8 2 Q0 0 6 8 L148 124 Q160 134 172 124 L314 8 Q320 0 312 2 Z" fill="#D8D2A6" />
          <path d="M8 2 L148 124 Q160 134 172 124 L312 2" fill="none" stroke="#03060F" strokeOpacity="0.15" strokeWidth="1.5" />
        </g>
      </svg>
      <div className="envelope-seal absolute top-[58%] left-1/2 -translate-x-1/2 -translate-y-1/2">
        <Seal size={56} breaking={breaking} />
      </div>
    </div>
  );
}
