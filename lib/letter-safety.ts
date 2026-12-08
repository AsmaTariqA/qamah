/**
 * Stranger letters stay anonymous for both people, so they can't carry a way
 * to reach the writer. The database flags the same patterns (held_reason in
 * supabase/migrations/20261208_features.sql); this gives the writer a reason
 * before they send.
 */
const CHECKS: { pattern: RegExp; reason: string }[] = [
  {
    pattern: /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|co|me|app|ly|gg|pk|uk|in|ae)\b)/i,
    reason: "a link",
  },
  { pattern: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, reason: "an email address" },
  { pattern: /\+?\d[\d\s().-]{7,}\d/, reason: "a phone number" },
  { pattern: /(^|\s)@[a-z0-9_.]{3,}|instagram|snapchat|telegram|t\.me\//i, reason: "a social handle" },
];

export const LETTER_MIN = 40;
export const LETTER_MAX = 2000;

/** Why a letter can't go out as written, or null when it's fine. */
export function letterProblem(body: string): string | null {
  const text = body.trim();
  if (!text) return "The letter is empty.";
  if (text.length < LETTER_MIN) return "Write a little more. A few sentences is plenty.";
  if (text.length > LETTER_MAX) return "Keep it under 2,000 characters.";
  const hit = CHECKS.find((c) => c.pattern.test(text));
  if (hit) return `It looks like it includes ${hit.reason}. Leave contact details out so the letter stays anonymous for you both.`;
  return null;
}
