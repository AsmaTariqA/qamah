"use client";

import { useTransition } from "react";
import { exitDemo, resetDemo, setDemoDay } from "@/app/demo/actions";
import { DEMO_JUMPS } from "@/lib/ramadan-day";

/** A thin strip above everything in demo mode: jump through the month, reset, or leave. */
export function DemoBar({ date }: { date: string }) {
  const [pending, startTransition] = useTransition();
  const current = DEMO_JUMPS.reduce((best, jump, i) => (jump.date <= date ? i : best), 0);

  return (
    <nav aria-label="Demo" className="border-b border-ink/20 bg-ink text-surface">
      <div className="flex items-center gap-3 overflow-x-auto px-5 py-2 md:px-8 lg:px-12">
        <span className="t-meta flex-none text-surface/70">Demo</span>
        <div className="flex flex-none items-center gap-1">
          {DEMO_JUMPS.map((jump, i) => (
            <button
              key={jump.label}
              type="button"
              disabled={pending}
              aria-current={i === current ? "step" : undefined}
              onClick={() => startTransition(() => setDemoDay(jump.date))}
              className={`h-8 rounded-[var(--radius-control)] px-3 text-[13px] whitespace-nowrap transition-colors duration-150 disabled:opacity-60 ${
                i === current ? "bg-surface text-ink" : "text-surface/80 hover:bg-surface/10 hover:text-surface"
              }`}
            >
              {jump.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-none items-center gap-1">
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => resetDemo())}
            className="h-8 rounded-[var(--radius-control)] px-3 text-[13px] text-surface/80 hover:bg-surface/10 hover:text-surface disabled:opacity-60"
          >
            Reset
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => exitDemo())}
            className="h-8 rounded-[var(--radius-control)] px-3 text-[13px] text-surface/80 hover:bg-surface/10 hover:text-surface disabled:opacity-60"
          >
            Exit
          </button>
        </div>
      </div>
    </nav>
  );
}
