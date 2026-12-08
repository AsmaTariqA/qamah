"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { StartOffset } from "@/lib/ramadan-day";
import { setStartOffset } from "@/app/today/actions";
import { ChoiceGroup } from "@/components/ui/form";
import { ErrorText } from "@/components/ui/layout";

/**
 * "Ramadan began for me on…": moon sighting differs by country, so the
 * person picks their own first day. Saving moves every day number, the dip
 * and the letter with it.
 */
export function StartDatePicker({
  choices,
  value,
  label = "Ramadan begins for me on",
}: {
  choices: { offset: StartOffset; label: string }[];
  value: StartOffset;
  label?: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState<StartOffset>(value);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function pick(offset: StartOffset) {
    if (offset === current || pending) return;
    const before = current;
    setCurrent(offset);
    setSaved(false);
    setError(null);
    startTransition(async () => {
      const result = await setStartOffset(offset);
      if (!result.ok) {
        setCurrent(before);
        setError(result.error);
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <ChoiceGroup
        label={label}
        value={current}
        onChange={pick}
        options={choices.map((c) => ({ value: c.offset, label: c.offset === 0 ? `${c.label} (estimate)` : c.label }))}
      />
      {pending && <span className="t-ui text-muted-foreground">Saving…</span>}
      {saved && !pending && <span className="t-ui text-muted-foreground">Saved. Your days follow this date now.</span>}
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}
