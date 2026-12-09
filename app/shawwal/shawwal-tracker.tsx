"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ErrorText, sectionNumber } from "@/components/ui/layout";
import { Moon } from "@/components/ui/moon";
import { toggleFast } from "./actions";

const FASTS = [1, 2, 3, 4, 5, 6];

/** Six moons, one per fast, in the real phase of the 2nd to 7th of Shawwal. Lit when fasted; any order. */
export function ShawwalTracker({ done }: { done: number[] }) {
  const router = useRouter();
  const [marked, setMarked] = useOptimistic(done, (current, next: { n: number; on: boolean }) =>
    next.on ? [...current, next.n] : current.filter((n) => n !== next.n),
  );
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function toggle(n: number) {
    const on = !marked.includes(n);
    setError(null);
    startTransition(async () => {
      setMarked({ n, on });
      const result = await toggleFast(n, on);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  }

  const count = marked.length;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex items-baseline gap-3">
        <span key={count} className="t-figure bump text-[88px]">
          {count}
        </span>
        <span className="t-body text-muted-foreground">
          {count === 6
            ? "All six. Alhamdulillah."
            : count === 0
              ? "Whenever you're ready."
              : `of six. The rest can come when they come.`}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        {FASTS.map((n) => {
          const on = marked.includes(n);
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              aria-label={`Fast ${n}`}
              onClick={() => toggle(n)}
              className="group flex flex-col gap-3 text-left transition-transform duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 active:scale-x-[1.04] active:scale-y-[0.92]"
            >
              <span
                className={`flex aspect-square items-center justify-center rounded-2xl transition-colors duration-300 ${on ? "bg-maroon" : "bg-night"}`}
              >
                <Moon month="shawwal" day={n + 1} size={72} glow={on ? "lit" : "dim"} pop={on} />
              </span>
              <span className="flex flex-col">
                <span className="t-ui font-semibold">Fast {sectionNumber(n)}</span>
                <span className={`t-meta ${on ? "text-ink" : "text-muted-foreground"}`}>
                  {on ? "Fasted" : "Tap when done"}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}
