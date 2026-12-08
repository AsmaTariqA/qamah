"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ErrorText, sectionNumber } from "@/components/ui/layout";
import { toggleFast } from "./actions";

const FASTS = [1, 2, 3, 4, 5, 6];

/** Six stamps, one per fast. Filled when fasted; any order. */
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
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-3 gap-6 sm:grid-cols-6">
        {FASTS.map((n) => {
          const on = marked.includes(n);
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              aria-label={`Fast ${n}`}
              onClick={() => toggle(n)}
              className="group flex flex-col items-center gap-2 rounded-[var(--radius-panel)] py-2 hover:bg-wash"
            >
              <span className="stamp" data-mark="completed" data-pressed={on}>
                {!on && <span className="hint" />}
                <span className="ink" />
              </span>
              <span className={`t-meta ${on ? "text-ink" : "text-muted-foreground group-hover:text-ink"}`}>
                Fast {sectionNumber(n)}
              </span>
            </button>
          );
        })}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
      <p className="t-body border-t border-rule pt-6">
        {count === 6
          ? "All six. Alhamdulillah."
          : count === 0
            ? "Whenever you're ready."
            : `${count} of six. The rest can come when they come.`}
      </p>
    </div>
  );
}
