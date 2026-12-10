/*
 * From Uiverse.io by Smit-Prajapati - https://uiverse.io/Smit-Prajapati/smart-liger-5
 * MIT License, Copyright (c) Smit-Prajapati (Smit Prajapati)
 *
 * Adapted into small dimensional illustrations for Qamah. The styles are
 * the `.q-orbit*` rules in app/globals.css.
 */
"use client";

import { useEffect, useRef, useState } from "react";

export type OrbitMotif = "intention" | "letter" | "return";

/** The glyph in the front circle: a point of intention, a folded letter, a path that comes back. */
function Glyph({ motif }: { motif: OrbitMotif }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (motif === "letter") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3" y="6" width="18" height="13" rx="2" {...common} />
        <path d="m3.5 7 8.5 6.5L20.5 7" {...common} />
      </svg>
    );
  }
  if (motif === "return") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 12a7 7 0 1 1-2.05-4.95" {...common} />
        <path d="M17.5 3.5v4h-4" {...common} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="currentColor" />
    </svg>
  );
}

/**
 * Concentric circles on a tilted plate under a sheet of glass, with a short
 * caption that says what they stand for:
 *
 * - `intention`: one point at the centre and the rings it reaches.
 * - `letter`: layers of an envelope closed by a seal.
 * - `return`: circles that have drifted apart and come back to one centre.
 *
 * Hover (or tap, or Enter) tilts the plate and lifts each circle in turn.
 */
export function Orbit({
  motif,
  plate = "maroon",
  label,
  text,
  size = 300,
  className = "",
}: {
  motif: OrbitMotif;
  plate?: "maroon" | "parchment" | "night";
  /** A small line above the caption, such as "Your intention". */
  label?: string;
  /** What the illustration means, in a few words. */
  text?: string;
  size?: number;
  className?: string;
}) {
  const [tilt, setTilt] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Touch screens have no hover: tilt while the figure is on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(hover: none)").matches) return;
    const io = new IntersectionObserver(([e]) => setTilt(e.isIntersecting), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      role="img"
      aria-label={[label, text].filter(Boolean).join(": ") || undefined}
      aria-hidden={label || text ? undefined : true}
      tabIndex={label || text ? 0 : -1}
      className={`q-orbit outline-none ${className}`}
      data-motif={motif}
      data-plate={plate}
      data-tilt={tilt ? "on" : undefined}
      style={{ ["--orbit-size" as string]: `${size}px` }}
      onClick={() => setTilt(!tilt)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setTilt(!tilt);
        }
      }}
    >
      <div className="q-orbit-plate">
        <div className="q-orbit-rings">
          <span className="q-orbit-ring" />
          <span className="q-orbit-ring" />
          <span className="q-orbit-ring" />
          <span className="q-orbit-ring" />
          <span className="q-orbit-ring">
            <Glyph motif={motif} />
          </span>
        </div>
        <div className="q-orbit-glass" />
        {(label || text) && (
          <div className="q-orbit-caption">
            {label && <span className="t-meta opacity-75">{label}</span>}
            {text && <span className="font-display text-[17px] leading-[1.25] font-medium">{text}</span>}
          </div>
        )}
      </div>
    </div>
  );
}
