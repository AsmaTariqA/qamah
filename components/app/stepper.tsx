import { sectionNumber } from "@/components/ui/layout";

/**
 * Steps of a guided flow. A vertical list beside the content on desktop,
 * a compact "Step 2 of 5" line on smaller screens.
 */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <>
      <p className="t-meta text-muted-foreground lg:hidden">
        Step {current + 1} of {steps.length} · {steps[current]}
      </p>
      <ol className="hidden flex-col gap-1 lg:flex" aria-label="Steps">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "next";
          return (
            <li
              key={s}
              aria-current={state === "current" ? "step" : undefined}
              className={`flex h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[14px] ${
                state === "current" ? "bg-wash-strong text-ink" : state === "done" ? "text-ink" : "text-faint"
              }`}
            >
              <span className="t-meta w-5">{sectionNumber(i + 1)}</span>
              {s}
            </li>
          );
        })}
      </ol>
    </>
  );
}
