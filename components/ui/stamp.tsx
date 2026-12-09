import { CHECK_STATES, type CheckState } from "@/lib/ramadan-day";

/** How a day went, in the person's own voice. */
export const STAMP_LABELS: Record<CheckState, string> = {
  completed: "I did it.",
  partial: "I did part of it.",
  backup: "I used my backup.",
  adjust: "Today was different.",
};

/** A check-in answer: one of the four, or "other" with the person's own words. */
export type CheckAnswer = CheckState | "other";

/**
 * The daily check-in: four answers to "How did today go?" plus "Other", as
 * rounded word buttons. The chosen one turns maroon and pops. "Other" opens
 * a short paragraph in the person's own words.
 */
export function CheckIn({
  label,
  value,
  note = "",
  disabled,
  onPress,
  onNote,
}: {
  label: string;
  value: CheckAnswer | undefined;
  note?: string;
  disabled?: boolean;
  onPress: (answer: CheckAnswer) => void;
  onNote?: (note: string) => void;
}) {
  return (
    <div className="segmented-wrap flex flex-col gap-3">
      <div role="group" aria-label={label} className="segmented">
        {CHECK_STATES.map((state) => (
          <button
            key={state}
            type="button"
            data-state={state}
            aria-pressed={value === state}
            disabled={disabled}
            onClick={() => onPress(state)}
          >
            {STAMP_LABELS[state]}
          </button>
        ))}
        {onNote && (
          <button type="button" aria-pressed={value === "other"} disabled={disabled} onClick={() => onPress("other")}>
            Other
          </button>
        )}
      </div>
      {value === "other" && onNote && (
        <textarea
          aria-label={`In your own words: ${label}`}
          className="rise-in ruled t-letter min-h-24 w-full resize-y rounded-2xl border-0 bg-wash px-4 py-2 text-ink placeholder:text-faint focus:outline-none"
          placeholder="In your own words, how did it go?"
          value={note}
          maxLength={1000}
          onChange={(e) => onNote(e.target.value)}
        />
      )}
    </div>
  );
}
