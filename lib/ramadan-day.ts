/**
 * The single source of "what day is it" for Qamah.
 *
 * Components never call `new Date()` themselves. They call `getArc()` (or the
 * server helper `readArc()` in lib/arc.ts, which also honours demo mode) and
 * read the phase and day from it.
 */

export type ArcPhase = "before" | "ramadan" | "eid" | "after";

export type Arc = {
  phase: ArcPhase;
  /** 1-based day of Ramadan while phase is "ramadan", otherwise null. */
  day: number | null;
  /** Total days in this Ramadan (29 or 30, set in RAMADAN). */
  length: number;
  /** Days until the first of Ramadan while phase is "before", otherwise null. */
  daysUntil: number | null;
  /** Days since Eid while phase is "eid" or "after" (Eid itself is 0), otherwise null. */
  daysSinceEid: number | null;
  /** True during the last ten nights. */
  lastTen: boolean;
  /** Calendar date the arc was computed for, as YYYY-MM-DD. */
  date: string;
  /** The first of Ramadan for this person, as YYYY-MM-DD (RAMADAN.start plus their offset). */
  start: string;
};

/**
 * Ramadan 1448. Astronomical estimate: 1 Ramadan on Mon 8 Feb 2027, Eid
 * al-Fitr on Wed 10 Mar 2027 if the month completes 30 days. Both depend on
 * the moon sighting, so update these once they are announced.
 */
export const RAMADAN = {
  start: "2027-02-08",
  length: 30,
} as const;

/** Cookie that pins the arc to a date in demo mode. */
export const DEMO_COOKIE = "qamah_demo_date";
/** Cookie holding the visitor's IANA time zone, set by the browser. */
export const TZ_COOKIE = "qamah_tz";
/** Cookie mirroring the person's saved start-date offset (setups.start_offset). */
export const START_COOKIE = "qamah_start_offset";

/**
 * Moon sighting differs by country, so each person can move their first of
 * Ramadan from the estimate: a day earlier, or up to two days later.
 */
export const START_OFFSETS = [-1, 0, 1, 2] as const;
export type StartOffset = (typeof START_OFFSETS)[number];

export function toStartOffset(value: unknown): StartOffset {
  const n = Number(value);
  return (START_OFFSETS as readonly number[]).includes(n) ? (n as StartOffset) : 0;
}

const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isISODate(value: string | undefined | null): value is string {
  return !!value && ISO_DATE.test(value);
}

/** Parses YYYY-MM-DD as a UTC day number, so time zones never shift it. */
function dayNumber(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

function isoFromDayNumber(n: number): string {
  return new Date(n * MS_PER_DAY).toISOString().slice(0, 10);
}

/** The calendar date of `now` in `timeZone` (or the runtime's zone), as YYYY-MM-DD. */
function calendarDate(now: Date, timeZone?: string): string {
  if (timeZone) {
    try {
      // en-CA formats as YYYY-MM-DD.
      return new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);
    } catch {
      // Unknown zone: fall through to the runtime's zone.
    }
  }
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Computes the arc. Pass `date` (YYYY-MM-DD) to pin a specific day, for demo
 * mode or tests; otherwise it reads the clock in `timeZone`. `startOffset`
 * moves this person's first of Ramadan (see START_OFFSETS).
 */
export function getArc(
  options: { date?: string; timeZone?: string; now?: Date; startOffset?: number } = {},
): Arc {
  const date = options.date ?? calendarDate(options.now ?? new Date(), options.timeZone);
  const start = dayNumber(RAMADAN.start) + toStartOffset(options.startOffset);
  const eid = start + RAMADAN.length;
  const today = dayNumber(date);

  const base = {
    length: RAMADAN.length,
    date,
    start: isoFromDayNumber(start),
    day: null,
    daysUntil: null,
    daysSinceEid: null,
    lastTen: false,
  };

  if (today < start) {
    return { ...base, phase: "before", daysUntil: start - today };
  }
  if (today < eid) {
    const day = today - start + 1;
    return { ...base, phase: "ramadan", day, lastTen: day > RAMADAN.length - 10 };
  }
  if (today === eid) {
    return { ...base, phase: "eid", daysSinceEid: 0 };
  }
  return { ...base, phase: "after", daysSinceEid: today - eid };
}

/** The calendar date of a given Ramadan day (1-based), as YYYY-MM-DD. Pass `arc.start` for this person's month. */
export function dateOfRamadanDay(day: number, start: string = RAMADAN.start): string {
  return isoFromDayNumber(dayNumber(start) + day - 1);
}

/** The calendar date `offset` days after Eid al-Fitr (0 is Eid), as YYYY-MM-DD. */
export function dateAfterEid(offset = 0, start: string = RAMADAN.start): string {
  return isoFromDayNumber(dayNumber(start) + RAMADAN.length + offset);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Mon 8 Feb" for a YYYY-MM-DD date. Pure: never reads the clock. */
export function formatDay(iso: string): string {
  const n = dayNumber(iso);
  const [, m, d] = iso.split("-").map(Number);
  return `${WEEKDAYS[(n + 4) % 7]} ${d} ${MONTHS[m - 1]}`;
}

/** The first-of-Ramadan dates a person can choose from, with the offset each one saves. */
export function startChoices(): { offset: StartOffset; date: string; label: string }[] {
  return START_OFFSETS.map((offset) => {
    const date = isoFromDayNumber(dayNumber(RAMADAN.start) + offset);
    return { offset, date, label: formatDay(date) };
  });
}

/** This person's offset, read back from their arc. */
export function startOffsetOf(arc: Arc): StartOffset {
  return toStartOffset(dayNumber(arc.start) - dayNumber(RAMADAN.start));
}

/** The points of the arc the demo slider jumps between. */
export const DEMO_JUMPS: { label: string; date: string }[] = [
  { label: "Before", date: isoFromDayNumber(dayNumber(RAMADAN.start) - 3) },
  { label: "Day 1", date: dateOfRamadanDay(1) },
  { label: "Day 11", date: dateOfRamadanDay(11) },
  { label: "Night 27", date: dateOfRamadanDay(27) },
  { label: "Eid", date: dateAfterEid(0) },
  { label: "Shawwal", date: dateAfterEid(6) },
];

/* ------------------------------------------------------------------ */
/* Dates                                                                */
/* ------------------------------------------------------------------ */

/** Adds `days` to a YYYY-MM-DD date. */
export function addDays(iso: string, days: number): string {
  return isoFromDayNumber(dayNumber(iso) + days);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  return dayNumber(b) - dayNumber(a);
}

/** The Monday-start week containing `iso`, as [first, last] dates. */
export function weekOf(iso: string): [string, string] {
  const n = dayNumber(iso);
  // 1970-01-01 was a Thursday; shift so Monday is 0.
  const weekday = (n + 3) % 7;
  return [isoFromDayNumber(n - weekday), isoFromDayNumber(n - weekday + 6)];
}

/* ------------------------------------------------------------------ */
/* Check-ins and the week-two dip                                       */
/* ------------------------------------------------------------------ */

/**
 * Four check-in states:
 *  completed — did the goal
 *  partial   — did some of it
 *  backup    — did the backup (smaller) version
 *  adjust    — it isn't working as set; it needs adjusting
 */
export type CheckState = "completed" | "partial" | "backup" | "adjust";
export const CHECK_STATES: CheckState[] = ["completed", "partial", "backup", "adjust"];

export type DatedCheck = { commitment_id: string; on_date: string; state: CheckState };

/** Week two begins on Day 8: the sealed letter and the stranger letter open. */
export const WEEK_TWO_FROM = 8;

/** A soft day is one where nothing was completed (every mark partial, backup or adjust, or none). */
export function isSoftDate(date: string, checkins: DatedCheck[]): boolean {
  return !checkins.some((c) => c.on_date === date && c.state === "completed");
}

/**
 * The `count` most recent dates before `date`, skipping rest days and never
 * before `floor`, newest first. Rest days (illness, travel, a break from
 * prayer) are not soft days: they are simply not counted.
 */
export function workingDatesBefore(date: string, count: number, rest: string[], floor: string): string[] {
  const resting = new Set(rest);
  const out: string[] = [];
  for (let d = addDays(date, -1); d >= floor && out.length < count; d = addDays(d, -1)) {
    if (!resting.has(d)) out.push(d);
  }
  return out;
}

/**
 * Dip mode: during Ramadan, when the last two days that weren't rest days
 * were both soft. In week two (Days 8–14), when most plans thin out, one soft
 * day of those two is enough. Never on a rest day itself.
 */
export function isDipActive(arc: Arc, checkins: DatedCheck[], rest: string[] = []): boolean {
  if (arc.phase !== "ramadan" || arc.day === null) return false;
  if (rest.includes(arc.date)) return false;
  const recent = workingDatesBefore(arc.date, 2, rest, arc.start);
  if (recent.length < 2) return false;
  const soft = recent.filter((d) => isSoftDate(d, checkins)).length;
  const weekTwo = arc.day >= WEEK_TWO_FROM && arc.day <= WEEK_TWO_FROM + 6;
  return weekTwo ? soft >= 1 : soft === 2;
}

/** The sealed letter opens around week two: from Day 8, or earlier if a dip arrives first. */
export function canOpenSelfLetter(arc: Arc, checkins: DatedCheck[], rest: string[] = []): boolean {
  if (arc.phase === "eid" || arc.phase === "after") return true;
  if (arc.phase !== "ramadan" || arc.day === null) return false;
  return arc.day >= WEEK_TWO_FROM || isDipActive(arc, checkins, rest);
}

/** The stranger letter can be received once, from week two onward. */
export function canReceiveStrangerLetter(arc: Arc): boolean {
  if (arc.phase === "eid" || arc.phase === "after") return true;
  return arc.phase === "ramadan" && arc.day !== null && arc.day >= WEEK_TWO_FROM;
}

/** The end-of-Ramadan reflection opens on the last two days of the month. */
export function canReflect(arc: Arc): boolean {
  if (arc.phase === "eid" || arc.phase === "after") return true;
  return arc.phase === "ramadan" && arc.day !== null && arc.day >= arc.length - 1;
}

/**
 * Has this commitment been hard lately? Two of its last three marks were
 * "partial" or "adjust", or the latest was "adjust". Qamah then offers a
 * smaller alternative instead of letting it be abandoned.
 */
export function isStruggling(commitmentId: string, uptoDate: string, checkins: DatedCheck[]): boolean {
  const recent = checkins
    .filter((c) => c.commitment_id === commitmentId && c.on_date <= uptoDate)
    .sort((a, b) => (a.on_date < b.on_date ? 1 : -1))
    .slice(0, 3);
  if (recent.length === 0) return false;
  if (recent[0].state === "adjust") return true;
  return recent.filter((c) => c.state === "partial" || c.state === "adjust").length >= 2;
}

/**
 * Returns, not streaks: how many times someone came back. A return is a date
 * a commitment was kept (completed, partial or backup) right after a date it
 * wasn't (unmarked or "adjust"), counted per commitment, never the first mark.
 * Rest days are skipped over: resting is not lapsing.
 */
export function countReturns(uptoDate: string, checkins: DatedCheck[], rest: string[] = []): number {
  const resting = new Set(rest);
  const byCommitment = new Map<string, Map<string, CheckState>>();
  for (const c of checkins) {
    if (c.on_date > uptoDate) continue;
    if (!byCommitment.has(c.commitment_id)) byCommitment.set(c.commitment_id, new Map());
    byCommitment.get(c.commitment_id)!.set(c.on_date, c.state);
  }

  let returns = 0;
  for (const dates of byCommitment.values()) {
    const first = [...dates.keys()].sort()[0];
    for (let d = addDays(first, 1); d <= uptoDate; d = addDays(d, 1)) {
      if (resting.has(d)) continue;
      let prev = addDays(d, -1);
      while (prev > first && resting.has(prev)) prev = addDays(prev, -1);
      const today = dates.get(d);
      const before = dates.get(prev);
      const kept = today === "completed" || today === "partial" || today === "backup";
      const lapsed = before === undefined || before === "adjust";
      if (kept && lapsed) returns++;
    }
  }
  return returns;
}
