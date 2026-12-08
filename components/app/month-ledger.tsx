import { RAMADAN, dateOfRamadanDay, type Arc } from "@/lib/ramadan-day";
import type { Commitment, DatedCheck } from "@/lib/types";
import { StampMark } from "@/components/ui/stamp";

/**
 * The month as a page of stamps: one row per goal, one mark per day.
 * Private, never compared with anyone; it shows what happened, not a streak.
 */
export function MonthLedger({ arc, commitments, checkins }: { arc: Arc; commitments: Commitment[]; checkins: DatedCheck[] }) {
  const today = arc.phase === "ramadan" ? arc.day : arc.phase === "before" ? 0 : RAMADAN.length + 1;
  const days = Array.from({ length: RAMADAN.length }, (_, i) => i + 1);
  const byKey = new Map(checkins.map((c) => [`${c.commitment_id}:${c.on_date}`, c.state]));

  return (
    <div className="flex flex-col gap-5">
      {commitments.map((c) => (
        <div key={c.id} className="flex flex-col gap-2">
          <span className="t-ui truncate">{c.plan_version === "goal" ? c.goal : c.backup}</span>
          <div className="grid grid-cols-[repeat(15,14px)] gap-1.5 sm:grid-cols-[repeat(30,14px)] lg:grid-cols-[repeat(15,14px)] xl:grid-cols-[repeat(15,14px)]">
            {days.map((d) => {
              const state = byKey.get(`${c.id}:${dateOfRamadanDay(d)}`);
              const future = today !== null && d > today;
              return (
                <span
                  key={d}
                  title={`Day ${d}`}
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
      </div>
    </div>
  );
}

function Legend({ state, label }: { state: "completed" | "partial" | "backup" | "adjust"; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <StampMark state={state} size="sm" />
      {label}
    </span>
  );
}
