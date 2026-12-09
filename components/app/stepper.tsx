import { sectionNumber } from "@/components/ui/layout";

/**
 * Steps of a guided flow. On desktop a column of square rows beside the
 * content: the current step is a maroon block, steps behind you are in full
 * words, steps ahead are faint. On smaller screens a row of short bars with
 * "Step 2 of 5" under it.
 */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <>
      <div className="flex flex-col gap-3 lg:hidden">
        <div className="flex gap-1.5" aria-hidden="true">
          {steps.map((s, i) => (
            <span
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i === current ? "bg-[var(--chosen-bg)]" : i < current ? "bg-ink" : "bg-wash-strong"
              }`}
            />
          ))}
        </div>
        <p className="t-meta text-muted-foreground">
          Step {current + 1} of {steps.length} · <span className="text-ink">{steps[current]}</span>
        </p>
      </div>
      <ol className="hidden flex-col gap-1 self-start lg:sticky lg:top-8 lg:flex" aria-label="Steps">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "current" : "next";
          return (
            <li
              key={s}
              aria-current={state === "current" ? "step" : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl px-4 font-label text-[14px] font-medium transition-colors duration-300 ${
                state === "current"
                  ? "bg-[var(--chosen-bg)] text-[var(--chosen-fg)]"
                  : state === "done"
                    ? "text-ink"
                    : "text-faint"
              }`}
            >
              <span className="t-figure w-5 text-[18px]">{sectionNumber(i + 1)}</span>
              {s}
            </li>
          );
        })}
      </ol>
    </>
  );
}
