import { SLOT_LABELS, type Commitment } from "@/lib/types";
import { sectionNumber } from "@/components/ui/layout";

/** The daily plan as a list: when, how long, what, and the backup. */
export function PlanList({ commitments, showDays = false }: { commitments: Commitment[]; showDays?: boolean }) {
  return (
    <ol className="divide-y divide-rule">
      {commitments.map((c, i) => {
        const goalFirst = c.plan_version === "goal";
        return (
          <li key={c.id} className="grid gap-2 px-5 py-5 md:grid-cols-[48px_160px_1fr] md:gap-6 md:px-6">
            <span className="t-meta text-muted-foreground">{sectionNumber(i + 1)}</span>
            <span className="t-ui text-muted-foreground">
              {SLOT_LABELS[c.slot]} · {goalFirst ? c.goal_minutes : c.backup_minutes} min
              {showDays && ` · ${c.days_per_week} ${c.days_per_week === 1 ? "day" : "days"} a week`}
            </span>
            <div className="flex flex-col gap-1">
              <span className="t-title">{goalFirst ? c.goal : c.backup}</span>
              <span className="t-ui text-muted-foreground">
                {goalFirst ? `Backup: ${c.backup}` : `Starting with the backup. The goal: ${c.goal}`}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
