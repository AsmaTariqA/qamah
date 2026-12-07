"use client";

import { useEffect } from "react";

/** Sets <html data-arc> so the paper shifts with the arc phase. */
export function ArcTint({ tint }: { tint: string }) {
  useEffect(() => {
    document.documentElement.dataset.arc = tint;
  }, [tint]);
  return null;
}
