import { SLOT_LABELS, type Commitment, type Slot } from "./types";
import { WEEK_TWO_FROM, dateOfRamadanDay } from "./ramadan-day";

/**
 * Builds an .ics file of the Ramadan plan: each goal as a daily event at its
 * time of day, with the backup in the description, and the sealed letter as
 * a reminder on Day 8. Reaches people in their own calendar, with no server
 * sending anything. Times are "floating" (no time zone), so they land at the
 * same clock time wherever the person is.
 */

/** A rough clock time for each slot. Prayer times move, so these are gentle defaults. */
const SLOT_TIMES: Record<Slot, string> = {
  before_fajr: "043000",
  after_fajr: "060000",
  midday: "130000",
  after_iftar: "193000",
  before_sleep: "220000",
  anytime: "110000",
};

const compact = (iso: string) => iso.replaceAll("-", "");

/** Escapes text for an iCalendar property value. */
function text(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Folds lines longer than 75 octets, as RFC 5545 asks. */
function fold(line: string): string {
  if (line.length <= 74) return line;
  const parts: string[] = [];
  for (let i = 0; i < line.length; i += 73) parts.push((i === 0 ? "" : " ") + line.slice(i, i + 73));
  return parts.join("\r\n");
}

export function planCalendar({
  commitments,
  start,
  length,
  stamp,
  origin,
  hasLetter,
}: {
  commitments: Commitment[];
  /** This person's first of Ramadan, YYYY-MM-DD. */
  start: string;
  length: number;
  /** DTSTAMP, as YYYYMMDDTHHMMSSZ. */
  stamp: string;
  origin: string;
  hasLetter: boolean;
}): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Qamah//Ramadan plan//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Qamah",
  ];

  for (const c of commitments) {
    const goal = c.plan_version === "goal" ? c.goal : c.backup;
    const minutes = c.plan_version === "goal" ? c.goal_minutes : c.backup_minutes;
    const time = SLOT_TIMES[c.slot];
    const description = [
      c.intention ? `Why: ${c.intention}` : "",
      `Today: ${goal} (${minutes} min)`,
      c.plan_version === "goal" ? `Hard day? The backup counts: ${c.backup} (${c.backup_minutes} min)` : "",
      `${SLOT_LABELS[c.slot]}. Move this to your own prayer times.`,
      `Check in: ${origin}/today`,
    ]
      .filter(Boolean)
      .join("\n");

    lines.push(
      "BEGIN:VEVENT",
      `UID:qamah-${c.id}-${compact(start)}@qamah`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${compact(start)}T${time}`,
      `DURATION:PT${Math.max(5, minutes)}M`,
      `RRULE:FREQ=DAILY;COUNT=${length}`,
      `SUMMARY:${text(goal)}`,
      `DESCRIPTION:${text(description)}`,
      `URL:${origin}/today`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${text(goal)}`,
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }

  if (hasLetter) {
    const day = compact(dateOfRamadanDay(WEEK_TWO_FROM, start));
    lines.push(
      "BEGIN:VEVENT",
      `UID:qamah-letter-${compact(start)}@qamah`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${day}T090000`,
      "DURATION:PT15M",
      "SUMMARY:Your letter from before Ramadan is ready",
      `DESCRIPTION:${text(`You wrote it for this week. Open it in Qamah: ${origin}/letters`)}`,
      `URL:${origin}/letters`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Your letter is ready to open",
      "TRIGGER:PT0M",
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
