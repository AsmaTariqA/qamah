import { CHECK_STATES, type CheckState } from "@/lib/ramadan-day";

export const STAMP_LABELS: Record<CheckState, string> = {
  completed: "Done",
  partial: "Partly",
  backup: "Backup",
  adjust: "Needs adjusting",
};

/** The mark alone, at check-in size or the small ledger size. */
export function StampMark({
  state,
  pressed = true,
  size = "md",
}: {
  state: CheckState | "rest" | "none";
  pressed?: boolean;
  size?: "md" | "sm";
}) {
  return (
    <span className="stamp" data-mark={state} data-pressed={pressed} data-size={size === "sm" ? "sm" : undefined}>
      {!pressed && state !== "none" && <span className="hint" />}
      {state !== "none" && <span className="ink" />}
    </span>
  );
}

/**
 * The daily check-in: four states on one segmented pill (uiverse "radio-inputs"
 * pattern, MIT, adapted). Words, not marks; the chosen state sits on ink.
 */
export function CheckIn({
  label,
  value,
  disabled,
  onPress,
}: {
  label: string;
  value: CheckState | undefined;
  disabled?: boolean;
  onPress: (state: CheckState) => void;
}) {
  return (
    <div className="segmented-wrap">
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
    </div>
    </div>
  );
}
