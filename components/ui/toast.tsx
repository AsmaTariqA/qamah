"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * A short notice that rises in at the bottom and leaves by itself:
 * "Your plan is updated." Announced politely to screen readers.
 */
export function Toast({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShown(false), 3300);
    return () => clearTimeout(t);
  }, []);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8">
      {shown && (
        <p className="q-toast on-surface rounded-xl bg-parchment px-5 py-3 font-label text-[15px] font-semibold text-night">
          {children}
        </p>
      )}
    </div>
  );
}
