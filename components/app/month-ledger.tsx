import { dateOfRamadanDay, type Arc } from "@/lib/ramadan-day";
import type { Commitment, DatedCheck } from "@/lib/types";
import { StampMark } from "@/components/ui/stamp";

/**
 * The month as a page of stamps: one row per goal, one mark per day.
 * Private, never compared with anyone; it shows what happened, not a streak.
 */
export function MonthLedger({
  arc,
  commitments,
  checkins,
  rest = [],
}: {
  arc: Arc;
  commitments: Commitment[];
  checkins: DatedCheck[];
  rest?: string[];
}) {
  const today = arc.phase === "ramadan" ? arc.day : arc.phase === "before" ? 0 : arc.length + 1;
  const days = Array.from({ length: arc.length }, (_, i) => i + 1);
  const byKey = new Map(checkins.map((c) => [`${c.commitment_id}:${c.on_date}`, c.state]));
  const resting = new Set(rest);

  return (
    <div className="flex flex-col gap-5">
      {commitments.map((c) => (
        <div key={c.id} className="flex flex-col gap-2">
          <span className="t-ui truncate">{c.plan_version === "goal" ? c.goal : c.backup}</span>
          <div className="grid grid-cols-[repeat(15,14px)] gap-1.5 sm:grid-cols-[repeat(30,14px)] lg:grid-cols-[repeat(15,14px)] xl:grid-cols-[repeat(15,14px)]">
            {days.map((d) => {
              const date = dateOfRamadanDay(d, arc.start);
              const state = resting.has(date) ? "rest" : byKey.get(`${c.id}:${date}`);
              const future = today !== null && d > today;
              return (
                <span
                  key={d}
                  title={`Day ${d}${state === "rest" ? ", rest day" : ""}`}
                  className={`${future ? "opacity-40" : ""} ${d === today ? "rounded-full ring-2 ring-seal ring-offset-1 ring-offset-surface" : ""}`}
                >
                  <StampMark state={state ?? "none"} size="sm" />
                </span>
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-x-4 gap-y-2 t-meta text-muted-foreground">
        <Legend state="completed" label="Done" />
        <Legend state="partial" label="Partly" />
        <Legend state="backup" label="Backup" />
        <Legend state="adjust" label="Needs adjusting" />
        {rest.length > 0 && <Legend state="rest" label="Rest day" />}
      </div>
    </div>
  );
}

function Legend({ state, label }: { state: "completed" | "partial" | "backup" | "adjust" | "rest"; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <StampMark state={state} size="sm" />
      {label}
    </span>
  );
}
