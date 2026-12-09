import { dateOfRamadanDay, type Arc, type CheckState } from "@/lib/ramadan-day";
import type { Commitment, DatedCheck } from "@/lib/types";
import { Moon, type MoonGlow } from "@/components/ui/moon";
import { STAMP_LABELS } from "@/components/ui/stamp";

/**
 * The month as a calendar read left to right: day numbers along the top in
 * four weeks and a bit, one row per plan, one moon per night in that night's
 * real phase. Today's column is marked from top to bottom. A kept day is a
 * bright moon, "Today was different" is half bright, a day not marked or
 * still to come is dim. Private, never compared with anyone.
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
  const cols = `minmax(150px,1.2fr) repeat(${arc.length}, 30px)`;
  const weekGap = (d: number) => (d > 1 && (d - 1) % 7 === 0 ? "ml-2" : "");

  return (
    <div className="flex flex-col gap-5">
      <div className="overflow-x-auto pb-2 [scrollbar-width:thin]">
        <div role="table" aria-label="Your month, night by night" className="flex min-w-max flex-col gap-1">
          <div role="row" className="grid items-end gap-x-1" style={{ gridTemplateColumns: cols }}>
            <span role="columnheader" className="t-meta text-muted-foreground">
              Night
            </span>
            {days.map((d) => (
              <span
                key={d}
                role="columnheader"
                className={`flex flex-col items-center gap-1 ${weekGap(d)} ${d === today ? "text-ink" : "text-muted-foreground"}`}
              >
                {d === today && <span className="t-meta text-[11px] font-semibold">Today</span>}
                <span className={`t-meta text-[12px] ${d === today ? "rounded-full bg-[var(--chosen-bg)] px-1.5 text-[var(--chosen-fg)]" : ""}`}>
                  {d}
                </span>
              </span>
            ))}
          </div>
          {commitments.map((c) => (
            <div
              key={c.id}
              role="row"
              className="grid items-center gap-x-1 rounded-2xl py-2 odd:bg-wash"
              style={{ gridTemplateColumns: cols }}
            >
              <span role="rowheader" className="t-ui truncate pr-3 pl-2 font-medium">
                {c.plan_version === "goal" ? c.goal : c.backup}
              </span>
              {days.map((d) => {
                const date = dateOfRamadanDay(d, arc.start);
                const isRest = resting.has(date);
                const state = isRest ? undefined : byKey.get(`${c.id}:${date}`);
                const future = today !== null && d > today;
                return (
                  <span
                    key={d}
                    role="cell"
                    title={`Night ${d}: ${isRest ? "rest day" : state ? STAMP_LABELS[state] : future ? "still to come" : "not marked"}`}
                    className={`flex justify-center ${weekGap(d)} ${d === today ? "rounded-full outline-2 outline-offset-1 outline-ink" : ""}`}
                  >
                    <Moon day={d} size={28} glow={glowFor(state, future)} />
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 t-meta">
        <Legend glow="lit" label="Did it, part of it, or the backup" />
        <Legend glow="half" label="Today was different" />
        <Legend glow="dim" label={rest.length > 0 ? "Not marked, rest day or still to come" : "Not marked or still to come"} />
      </div>
    </div>
  );
}

function glowFor(state: CheckState | undefined, future: boolean): MoonGlow {
  if (future || !state) return "dim";
  return state === "adjust" ? "half" : "lit";
}

function Legend({ glow, label }: { glow: MoonGlow; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <Moon day={15} size={22} glow={glow} />
      {label}
    </span>
  );
}
