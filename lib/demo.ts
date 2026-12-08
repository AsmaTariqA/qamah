import type { CheckState } from "./ramadan-day";
import type { CommitmentDraft, Setup } from "./types";

/** The sample person in demo mode. Real-sounding, not placeholder text. */
export const DEMO_SETUP: Setup = {
  improve: "I want my Quran and my prayer to feel like mine again, not something I rush through between meetings.",
  available_minutes: 90,
  responsibilities: ["work", "household"],
};

export const DEMO_COMMITMENTS: CommitmentDraft[] = [
  {
    intention: "To feel close to the Quran again",
    goal: "Read one juz",
    goal_minutes: 40,
    backup: "Read one page, slowly",
    backup_minutes: 5,
    slot: "after_fajr",
  },
  {
    intention: "To stand in prayer at night",
    goal: "Pray Taraweeh at the masjid",
    goal_minutes: 60,
    backup: "Pray two rakah at home before bed",
    backup_minutes: 10,
    slot: "after_iftar",
  },
  {
    intention: "To give without thinking twice",
    goal: "Give sadaqah and note who it helped",
    goal_minutes: 10,
    backup: "Put one coin in the jar",
    backup_minutes: 1,
    slot: "anytime",
  },
];

export const DEMO_LETTER = `If you're reading this, it's probably the second week and you're tired. Maybe you've missed Taraweeh a few nights and told yourself it doesn't matter anymore.

It matters. Not the perfect version. The page. The two rakah. The coin in the jar.

You set those backups because you knew this week would come, and you wanted to be kind to the person standing in it. That's you. Be kind.

Come back tonight. That's all.`;

/** Ramadan days the sample person took as rest days (a fever mid-month). */
export const DEMO_REST_DAYS = [16];

/**
 * The demo month. A strong start, two soft days (6–7) that bring on the dip,
 * Taraweeh getting hard around days 9–10 so Qamah offers a smaller version,
 * an uneven middle, and a steadier last ten.
 */
export function demoState(index: number, day: number): CheckState {
  if (day <= 5) {
    if (index === 1 && day === 3) return "partial";
    return "completed";
  }
  if (day <= 7) {
    const soft: CheckState[][] = [
      ["backup", "partial", "backup"],
      ["partial", "backup", "completed"],
    ];
    // Day 7 keeps the coin in the jar but nothing else in full.
    const state = soft[day - 6][index];
    return day === 7 && index === 2 ? "backup" : state;
  }
  if (day <= 10) {
    if (index === 1) return day === 8 ? "backup" : day === 9 ? "partial" : "adjust";
    return day === 9 && index === 0 ? "backup" : "completed";
  }
  if (day <= 20) {
    if (index === 1) return day % 3 === 0 ? "completed" : "backup";
    if (index === 2 && day === 15) return "partial";
    return (day + index) % 4 === 0 ? "backup" : "completed";
  }
  if (index === 2 && day % 2 === 0) return "backup";
  if (index === 1 && day % 5 === 0) return "partial";
  return "completed";
}
