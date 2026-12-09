import { SLOT_LABELS, type Commitment } from "@/lib/types";

/**
 * The daily plan as tiles: one rounded card per goal, its minutes large,
 * the time of day as a pill, and the hard-day backup set apart below.
 */
export function PlanList({ commitments, showDays = false }: { commitments: Commitment[]; showDays?: boolean }) {
  return (
    <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {commitments.map((c) => {
        const goalFirst = c.plan_version === "goal";
        const minutes = goalFirst ? c.goal_minutes : c.backup_minutes;
        return (
          <li key={c.id} className="flex flex-col gap-5 rounded-3xl bg-surface p-6 text-ink">
            <div className="flex items-start justify-between gap-3">
              <span className="t-meta rounded-full bg-wash px-3 py-1">{SLOT_LABELS[c.slot]}</span>
              <span className="flex items-baseline gap-1">
                <span className="t-figure text-[36px]">{minutes}</span>
                <span className="t-meta text-muted-foreground">min</span>
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="t-title">{goalFirst ? c.goal : c.backup}</span>
              {showDays && (
                <span className="t-ui text-muted-foreground">
                  {c.days_per_week} {c.days_per_week === 1 ? "day" : "days"} a week
                </span>
              )}
            </div>
            <div className="mt-auto flex flex-col gap-0.5 rounded-2xl bg-wash px-4 py-3">
              <span className="t-meta text-muted-foreground">{goalFirst ? "On a hard day" : "Starting small. The goal"}</span>
              <span className="t-ui">{goalFirst ? c.backup : c.goal}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
