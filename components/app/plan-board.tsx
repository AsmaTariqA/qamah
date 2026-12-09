"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { editCommitment } from "@/app/plan/actions";
import { SLOTS, SLOT_LABELS, type Commitment, type Slot } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/layout";
import { Field, Input, Select } from "@/components/ui/form";
import { Toast } from "@/components/ui/toast";

const COLUMNS = [
  { title: "Intentions", sub: "" },
  { title: "Daily plan", sub: "" },
  { title: "Backups", sub: "" },
] as const;

/**
 * The plan as three columns read left to right: why, what, and what if.
 * Each commitment is one row across them, so an intention, its plan and its
 * backup sit side by side. On phones each row stacks into one block.
 * "Edit plan" turns the rows into fields in place.
 */
export function PlanBoard({ commitments, editable = true }: { commitments: Commitment[]; editable?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState(0);

  return (
    <section aria-label="Your plan" className="flex flex-col gap-4">
      {toast > 0 && <Toast key={toast}>Your plan is updated.</Toast>}

      <div className="hidden gap-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1.1fr)]">
        {COLUMNS.map((c) => (
          <div key={c.title} className="flex flex-col gap-1 px-2">
            <h2 className="t-title">{c.title}</h2>
            {c.sub && <p className="t-ui text-muted-foreground">{c.sub}</p>}
          </div>
        ))}
      </div>

      <ol className="flex flex-col gap-4">
        {commitments.map((c) =>
          editing ? (
            <EditRow key={c.id} commitment={c} onSaved={() => setToast((t) => t + 1)} />
          ) : (
            <Row key={c.id} commitment={c} />
          ),
        )}
      </ol>

      {editable && (
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {editing ? (
            <Button variant="secondary" onClick={() => setEditing(false)}>
              Done
            </Button>
          ) : (
            <Button variant="primary" arrow onClick={() => setEditing(true)}>
              Edit plan
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

function Row({ commitment: c }: { commitment: Commitment }) {
  const goalFirst = c.plan_version === "goal";
  return (
    <li className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1.1fr)] md:gap-4">
      <div className="on-maroon flex flex-col justify-between gap-6 rounded-[24px] bg-maroon p-6 text-parchment">
        <span className="t-meta md:hidden">Your intention</span>
        <p className="font-display text-[22px] leading-[1.25] font-medium">{c.intention || c.goal}</p>
      </div>
      <div className="flex flex-col justify-between gap-6 rounded-[24px] bg-surface p-6 text-ink">
        <div className="flex items-start justify-between gap-4">
          <span className="t-meta text-muted-foreground">
            {SLOT_LABELS[c.slot]}
            {goalFirst ? "" : " · Starting with the backup"}
          </span>
          <span className="flex items-baseline gap-1">
            <span className="t-figure text-[32px]">{c.goal_minutes}</span>
            <span className="t-meta text-muted-foreground">min</span>
          </span>
        </div>
        <p className="t-title">{c.goal}</p>
      </div>
      <div className="flex flex-col justify-between gap-6 rounded-[24px] bg-wash-strong p-6">
        <div className="flex items-start justify-between gap-4">
          <span className="t-meta text-muted-foreground">On a difficult day</span>
          <span className="flex items-baseline gap-1">
            <span className="t-figure text-[32px]">{c.backup_minutes}</span>
            <span className="t-meta text-muted-foreground">min</span>
          </span>
        </div>
        <p className="t-title">{c.backup}</p>
      </div>
    </li>
  );
}

const MINUTES = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 45, 60, 90, 120];

function EditRow({ commitment: c, onSaved }: { commitment: Commitment; onSaved: () => void }) {
  const router = useRouter();
  const [intention, setIntention] = useState(c.intention);
  const [goal, setGoal] = useState(c.goal);
  const [goalMinutes, setGoalMinutes] = useState(c.goal_minutes);
  const [backup, setBackup] = useState(c.backup);
  const [backupMinutes, setBackupMinutes] = useState(c.backup_minutes);
  const [slot, setSlot] = useState<Slot>(c.slot);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty =
    intention !== c.intention ||
    goal !== c.goal ||
    goalMinutes !== c.goal_minutes ||
    backup !== c.backup ||
    backupMinutes !== c.backup_minutes ||
    slot !== c.slot;

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await editCommitment(c.id, {
        intention,
        goal,
        goal_minutes: goalMinutes,
        backup,
        backup_minutes: backupMinutes,
        slot,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSaved();
      router.refresh();
    });
  }

  const minuteOptions = (value: number) => Array.from(new Set([...MINUTES, value])).sort((a, b) => a - b);

  return (
    <li className="rise-in flex flex-col gap-6 rounded-[24px] bg-surface p-6 text-ink md:p-8">
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1.1fr)]">
        <Field label="Your intention">
          <Input personal value={intention} maxLength={300} onChange={(e) => setIntention(e.target.value)} />
        </Field>
        <div className="flex flex-col gap-4">
          <Field label="Original plan">
            <Input personal value={goal} maxLength={200} onChange={(e) => setGoal(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Minutes">
              <Select value={goalMinutes} onChange={(e) => setGoalMinutes(Number(e.target.value))}>
                {minuteOptions(goalMinutes).map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="When">
              <Select value={slot} onChange={(e) => setSlot(e.target.value as Slot)}>
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {SLOT_LABELS[s]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <Field label="Backup plan">
            <Input personal value={backup} maxLength={200} onChange={(e) => setBackup(e.target.value)} />
          </Field>
          <Field label="Minutes">
            <Select value={backupMinutes} onChange={(e) => setBackupMinutes(Number(e.target.value))}>
              {minuteOptions(backupMinutes).map((m) => (
                <option key={m} value={m}>
                  {m} min
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button variant="secondary" size="sm" disabled={!dirty || pending} onClick={save}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {error && <ErrorText>{error}</ErrorText>}
      </div>
    </li>
  );
}
