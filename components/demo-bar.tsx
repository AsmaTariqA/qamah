"use client";

import { useEffect, useRef, useTransition } from "react";
import { usePathname } from "next/navigation";
import { exitDemo, resetDemo, setDemoDay } from "@/app/demo/actions";
import { DEMO_JUMPS } from "@/lib/ramadan-day";

const APP_ROUTES = ["/prepare", "/today", "/plan", "/letters", "/reflect", "/shawwal", "/account"];

/**
 * Demo mode: a slim ink strip above everything. The jumps scroll sideways on
 * small screens while Reset and Exit stay pinned on the right, so leaving the
 * demo is always one tap away.
 */
export function DemoBar({ date }: { date: string }) {
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const current = DEMO_JUMPS.reduce((best, jump, i) => (jump.date <= date ? i : best), 0);
  const activeRef = useRef<HTMLButtonElement>(null);

  // Keep the current jump in view when the strip is scrolled on a phone.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);

  // Only inside the app. The landing, sign-in and demo intro pages stay clean.
  if (!APP_ROUTES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  return (
    <nav aria-label="Demo" className="relative z-30 bg-ink text-paper" aria-busy={pending}>
      <div className="mx-auto flex h-12 max-w-[1440px] items-center gap-2 pl-3 pr-2 md:gap-3 md:px-6">
        <span className="hidden flex-none rounded-full border border-paper/25 px-2.5 py-0.5 font-label text-[11px] font-medium tracking-[0.06em] text-paper/80 uppercase sm:inline">
          Demo
        </span>

        <div className="relative min-w-0 flex-1">
          <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {DEMO_JUMPS.map((jump, i) => {
              const active = i === current;
              return (
                <button
                  key={jump.label}
                  ref={active ? activeRef : undefined}
                  type="button"
                  disabled={pending}
                  aria-current={active ? "step" : undefined}
                  onClick={() => startTransition(() => setDemoDay(jump.date))}
                  className={`h-8 flex-none rounded-full px-3.5 font-label text-[12.5px] font-medium whitespace-nowrap transition-colors duration-150 disabled:opacity-60 ${
                    active ? "bg-paper text-ink" : "text-paper/75 hover:bg-paper/10 hover:text-paper"
                  }`}
                >
                  {jump.label}
                </button>
              );
            })}
          </div>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-ink md:hidden" />
        </div>

        <div className="flex flex-none items-center gap-1 border-l border-paper/20 pl-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => resetDemo())}
            className="h-8 rounded-full px-2.5 font-label text-[12.5px] font-medium text-paper/75 hover:bg-paper/10 hover:text-paper disabled:opacity-60"
          >
            Reset
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => exitDemo())}
            className="h-8 rounded-full border border-paper/30 px-3.5 font-label text-[12.5px] font-medium text-paper hover:bg-paper hover:text-ink disabled:opacity-60"
          >
            Exit
          </button>
        </div>
      </div>
    </nav>
  );
}
