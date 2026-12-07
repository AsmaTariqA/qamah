import type { CheckState } from "@/lib/ramadan-day";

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
  state: CheckState | "none";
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
 * A check-in stamp: 40px circle, 1.5px ink stroke. Done fills it, Backup
 * the left half, Partly the centre; Needs adjusting is a dashed outline.
 */
export function Stamp({
  state,
  pressed,
  disabled,
  onPress,
}: {
  state: CheckState;
  pressed: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onPress}
      className={`group flex min-w-0 flex-1 flex-col items-center gap-2 rounded-[var(--radius-control)] px-2 py-3 transition-colors duration-150 disabled:cursor-wait sm:flex-none sm:px-3 ${
        pressed ? "bg-wash-strong" : "hover:bg-wash"
      }`}
    >
      <StampMark state={state} pressed={pressed} />
      <span className={`t-meta text-center ${pressed ? "text-ink" : "text-muted group-hover:text-ink"}`}>
        {STAMP_LABELS[state]}
      </span>
    </button>
  );
}
