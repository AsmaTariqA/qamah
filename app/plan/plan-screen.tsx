import type { Arc } from "@/lib/ramadan-day";
import type { Adjustment, Commitment, Setup } from "@/lib/types";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { PlanBoard } from "@/components/app/plan-board";

const RESPONSIBILITY_WORDS: Record<string, string> = {
  work: "work",
  study: "study",
  caregiving: "caring for others",
  household: "home",
  health: "health",
  commute: "a commute",
};

/**
 * The Plan screen. First the promise ("A plan with room to change") beside
 * what the person hoped for, then the plan as intention, plan and backup side
 * by side, then the quieter facts: minutes, calendar, what changed.
 */
export function PlanScreen({
  arc,
  setup,
  ramadan,
  after,
  adjustments,
}: {
  arc: Arc;
  setup: Setup | null;
  ramadan: Commitment[];
  after: Commitment[];
  adjustments: Adjustment[];
}) {
  const late = arc.phase === "eid" || arc.phase === "after";
  const showAfter = after.length > 0;
  const current = late && showAfter ? after : ramadan;
  const planned = ramadan.reduce((sum, c) => sum + (c.plan_version === "goal" ? c.goal_minutes : c.backup_minutes), 0);

  return (
    <>
      <header className="grid gap-6 lg:grid-cols-12 lg:items-end">
        <div className="flex flex-col gap-3 lg:col-span-7">
          <p className="t-meta text-muted-foreground">{late && showAfter ? "After Ramadan" : "Your Ramadan plan"}</p>
          <h1 className="t-display">A plan with room to change.</h1>
        </div>
        {setup && (
          <blockquote className="flex flex-col gap-2 border-l-4 border-maroon pl-5 lg:col-span-5">
            <span className="t-meta text-muted-foreground">You hoped</span>
            <p className="t-letter">{setup.improve}</p>
          </blockquote>
        )}
      </header>

      <PlanBoard commitments={current} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {setup && (
          <section className="flex flex-col justify-between gap-4 rounded-[24px] bg-wash p-6">
            <span className="t-meta text-muted-foreground">Planned each day</span>
            <span className="flex items-baseline gap-2">
              <span className="t-figure text-[48px]">{planned}</span>
              <span className="t-ui text-muted-foreground">of {setup.available_minutes} min</span>
            </span>
            {setup.responsibilities.length > 0 && (
              <p className="t-ui text-muted-foreground">
                Around {setup.responsibilities.map((r) => RESPONSIBILITY_WORDS[r] ?? r).join(", ")}.
              </p>
            )}
          </section>
        )}
        {(arc.phase === "before" || arc.phase === "ramadan") && (
          <section className="flex flex-col justify-between gap-4 rounded-[24px] bg-wash p-6">
            <span className="t-meta text-muted-foreground">In your calendar</span>
            <a href="/plan/calendar" download className={buttonClass("secondary", "sm", "self-start")}>
              Add to calendar →
            </a>
          </section>
        )}
        <section className="flex flex-col justify-between gap-4 rounded-[24px] bg-wash p-6">
          <span className="t-meta text-muted-foreground">Days got harder?</span>
          <ButtonLink href="/agent" variant="secondary" size="sm" arrow className="self-start">
            Adjust with Qamah
          </ButtonLink>
        </section>
        <section className="flex flex-col gap-3 rounded-[24px] bg-wash p-6">
          <span className="t-meta text-muted-foreground">What changed</span>
          {adjustments.length === 0 ? (
            <p className="t-ui">Nothing here yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {adjustments.slice(-4).map((a, i) => (
                <li key={i} className="flex flex-col gap-0.5">
                  <span className="t-ui font-medium">
                    {a.kind === "use_backup" ? "Switched to the backup" : a.kind === "edit" ? "Edited" : "Made smaller"}
                  </span>
                  <span className="t-ui text-muted-foreground">
                    {a.from_goal} → {a.to_goal}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {late && showAfter && ramadan.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="t-heading">During Ramadan</h2>
          <PlanBoard commitments={ramadan} editable={false} />
        </section>
      )}
    </>
  );
}
