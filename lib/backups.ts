import type { CommitmentDraft } from "./types";

/**
 * Common Ramadan goals, each with a backup already worked out. Writing the
 * smaller version of a goal is the hardest step in Prepare, so Qamah offers
 * one. Rule-based: keywords in the goal pick the idea, nothing is generated.
 */
export type GoalIdea = CommitmentDraft & { label: string; keywords: string[] };

export const GOAL_IDEAS: GoalIdea[] = [
  {
    label: "Quran",
    keywords: ["quran", "qur'an", "juz", "surah", "recite", "recitation", "khatm", "tilawah", "mushaf"],
    intention: "To feel close to the Quran again",
    goal: "Read one juz",
    goal_minutes: 40,
    backup: "Read one page, slowly",
    backup_minutes: 5,
    slot: "after_fajr",
  },
  {
    label: "Taraweeh",
    keywords: ["taraweeh", "tarawih", "qiyam", "night prayer", "tahajjud", "rakah", "rak'ah", "witr"],
    intention: "To stand in prayer at night",
    goal: "Pray Taraweeh",
    goal_minutes: 60,
    backup: "Pray two rakah and witr at home",
    backup_minutes: 10,
    slot: "after_iftar",
  },
  {
    label: "Sadaqah",
    keywords: ["sadaqah", "sadaqa", "charity", "give", "donate", "donation", "zakat"],
    intention: "To give without thinking twice",
    goal: "Give sadaqah and note who it helped",
    goal_minutes: 10,
    backup: "Put one coin in the jar",
    backup_minutes: 1,
    slot: "anytime",
  },
  {
    label: "Dhikr",
    keywords: ["dhikr", "zikr", "tasbih", "tasbeeh", "adhkar", "azkar", "istighfar", "salawat"],
    intention: "To keep Allah in mind through the day",
    goal: "Morning and evening adhkar",
    goal_minutes: 15,
    backup: "SubhanAllah, Alhamdulillah, Allahu Akbar, 33 times each",
    backup_minutes: 3,
    slot: "after_fajr",
  },
  {
    label: "Dua",
    keywords: ["dua", "du'a", "supplication", "ask allah"],
    intention: "To ask for what I really need",
    goal: "Ten quiet minutes of dua before iftar",
    goal_minutes: 10,
    backup: "One dua in my own words at iftar",
    backup_minutes: 1,
    slot: "after_iftar",
  },
  {
    label: "Prayer on time",
    keywords: ["salah", "salat", "prayer", "pray", "namaz", "on time", "masjid", "mosque"],
    intention: "To pray on time, not at the last minute",
    goal: "Pray each prayer within its first half hour",
    goal_minutes: 25,
    backup: "Pray each prayer before its time ends",
    backup_minutes: 25,
    slot: "anytime",
  },
  {
    label: "Learning",
    keywords: ["tafsir", "tafseer", "learn", "study", "lecture", "seerah", "hadith", "arabic", "book"],
    intention: "To understand what I read",
    goal: "One tafsir lesson",
    goal_minutes: 30,
    backup: "Read the translation of one ayah",
    backup_minutes: 3,
    slot: "before_sleep",
  },
  {
    label: "Less phone",
    keywords: ["phone", "screen", "social media", "scroll", "instagram", "tiktok", "youtube"],
    intention: "To give my attention back to what matters",
    goal: "No phone from iftar until after Taraweeh",
    goal_minutes: 90,
    backup: "Phone in another room during iftar",
    backup_minutes: 30,
    slot: "after_iftar",
  },
];

/** The idea whose keywords match this goal, if any. */
export function ideaForGoal(goal: string): GoalIdea | null {
  const text = goal.toLowerCase();
  if (text.trim().length < 3) return null;
  return GOAL_IDEAS.find((idea) => idea.keywords.some((k) => text.includes(k))) ?? null;
}
