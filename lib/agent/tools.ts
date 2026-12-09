import "server-only";

import type { Arc } from "@/lib/ramadan-day";
import { addDays } from "@/lib/ramadan-day";
import { getCommitments, getRestDays, getSetup } from "@/lib/data";
import type { Session } from "@/lib/supabase/server";
import { SLOTS, SLOT_LABELS, type Commitment, type Setup } from "@/lib/types";
import { analyzePlan, type Circumstances, type Energy, type PlanAnalysis } from "./analyze";
import type { ToolDefinition } from "./groq";
import { dailyMinutes, sameFields, planFieldsOf, type AgentCheckin, type Proposal, type ProposalSource, type StoredChange } from "./types";
import { isUuid, revalidateStored, validateProposal, type ValidatedProposal } from "./validate";

/**
 * Qamah Agent's server-side tools. Every one runs as the signed-in person,
 * through their own Supabase session, so row level security scopes it to
 * their rows; ids are checked against their commitments as well.
 *
 * The model may call get_user_plan, get_recent_check_ins, analyze_plan and
 * propose_plan_update. save_approved_plan_update is NOT offered to the model:
 * it runs only from the Approve button (app/agent/actions.ts), and it checks
 * on the server that the proposal is the person's, pending and current.
 */

export type AgentContext = {
  session: Session;
  arc: Arc;
  phase: "ramadan" | "after";
  setup: Setup | null;
  commitments: Commitment[];
  /** Loaded lazily by get_recent_check_ins. */
  checkins?: AgentCheckin[];
  rest?: string[];
};

/** Which commitments the agent works on: the after-Ramadan habits once they exist, otherwise Ramadan's. */
export async function loadContext(session: Session, arc: Arc): Promise<AgentContext> {
  const [setup, ramadan, after] = await Promise.all([
    getSetup(session.supabase),
    getCommitments(session.supabase, "ramadan"),
    arc.phase === "eid" || arc.phase === "after" ? getCommitments(session.supabase, "after") : Promise.resolve([]),
  ]);
  const useAfter = after.length > 0;
  return { session, arc, phase: useAfter ? "after" : "ramadan", setup, commitments: useAfter ? after : ramadan };
}

/* ------------------------------------------------------------------ */
/* get_user_plan                                                        */
/* ------------------------------------------------------------------ */

export function getUserPlan(ctx: AgentContext) {
  const { arc, setup, commitments } = ctx;
  return {
    today: {
      date: arc.date,
      phase: arc.phase,
      ramadan_day: arc.day,
      days_until_ramadan: arc.daysUntil,
      days_since_eid: arc.daysSinceEid,
      last_ten_nights: arc.lastTen,
    },
    plan_phase: ctx.phase,
    setup: setup
      ? {
          hoped_to_improve: setup.improve,
          minutes_available_per_day: setup.available_minutes,
          responsibilities: setup.responsibilities,
        }
      : null,
    goals: commitments.map((c) => ({
      commitment_id: c.id,
      intention: c.intention,
      goal: c.goal,
      goal_minutes: c.goal_minutes,
      backup: c.backup,
      backup_minutes: c.backup_minutes,
      current_version: c.plan_version,
      minutes_per_day_now: dailyMinutes(c),
      time_of_day: c.slot,
      time_of_day_label: SLOT_LABELS[c.slot],
      days_per_week: c.days_per_week,
    })),
    planned_minutes_per_day: commitments.reduce((s, c) => s + dailyMinutes(c), 0),
  };
}

/* ------------------------------------------------------------------ */
/* get_recent_check_ins                                                 */
/* ------------------------------------------------------------------ */

async function loadCheckins(ctx: AgentContext, days: number): Promise<{ checkins: AgentCheckin[]; rest: string[] }> {
  const from = addDays(ctx.arc.date, -(days - 1));
  const ids = ctx.commitments.map((c) => c.id);
  if (ids.length === 0) return { checkins: [], rest: [] };
  const query = (columns: string) =>
    ctx.session.supabase
      .from("checkins")
      .select(columns)
      .in("commitment_id", ids)
      .gte("on_date", from)
      .lte("on_date", ctx.arc.date)
      .order("on_date");
  let { data, error } = await query("commitment_id, on_date, state, note");
  // Before the Dec 9 migration there is no note column.
  if (error && ["PGRST204", "42703"].includes(error.code)) {
    ({ data, error } = await query("commitment_id, on_date, state"));
  }
  if (error) throw error;
  const rest = (await getRestDays(ctx.session.supabase)).filter((d) => d >= from && d <= ctx.arc.date);
  const checkins = ((data ?? []) as unknown as Partial<AgentCheckin>[]).map((r) => ({
    commitment_id: r.commitment_id!,
    on_date: r.on_date!,
    state: r.state!,
    note: r.note ?? null,
  }));
  return { checkins, rest };
}

export async function getRecentCheckIns(ctx: AgentContext, days = 14) {
  const span = Math.min(30, Math.max(1, Math.round(days)));
  if (!ctx.checkins || !ctx.rest) {
    const loaded = await loadCheckins(ctx, 30);
    ctx.checkins = loaded.checkins;
    ctx.rest = loaded.rest;
  }
  const from = addDays(ctx.arc.date, -(span - 1));
  const rows = ctx.checkins.filter((c) => c.on_date >= from);
  const goalOf = new Map(ctx.commitments.map((c) => [c.id, c.goal]));
  const LABEL = { completed: "did it", partial: "did part of it", backup: "used the backup", adjust: "today was different" } as const;
  return {
    from,
    to: ctx.arc.date,
    count: rows.length,
    note:
      rows.length === 0
        ? ctx.arc.phase === "before"
          ? "Ramadan has not started. There are no check-ins. Do not describe any progress."
          : "No check-ins were recorded in this period. Do not describe any progress; ask the person instead."
        : "Only these rows exist. Days not listed were not marked; that is not the same as missed.",
    rest_days: ctx.rest.filter((d) => d >= from),
    check_ins: rows.map((r) => ({
      date: r.on_date,
      commitment_id: r.commitment_id,
      goal: goalOf.get(r.commitment_id) ?? "",
      state: r.state,
      meaning: LABEL[r.state],
      ...(r.note ? { their_words: r.note } : {}),
    })),
  };
}

/* ------------------------------------------------------------------ */
/* analyze_plan                                                         */
/* ------------------------------------------------------------------ */

export async function runAnalysis(ctx: AgentContext, circumstances: Circumstances = {}): Promise<PlanAnalysis> {
  if (!ctx.checkins || !ctx.rest) await getRecentCheckIns(ctx, 14);
  return analyzePlan({
    arc: ctx.arc,
    commitments: ctx.commitments,
    setup: ctx.setup,
    checkins: ctx.checkins ?? [],
    rest: ctx.rest ?? [],
    circumstances,
  });
}

/* ------------------------------------------------------------------ */
/* propose_plan_update                                                  */
/* ------------------------------------------------------------------ */

export type ProposeResult =
  | { ok: true; proposal: Proposal; warnings: string[] }
  | { ok: false; errors: string[]; warnings: string[]; storage?: boolean };

/**
 * Validates a proposal and stores it as pending. It changes nothing in the
 * plan. Any earlier pending proposal is superseded, so only one is live.
 */
export async function proposePlanUpdate(
  ctx: AgentContext,
  raw: unknown,
  source: ProposalSource,
  model: string | null,
): Promise<ProposeResult> {
  const result = validateProposal(raw, ctx.commitments);
  if (!result.ok) return result;
  const stored = await storeProposal(ctx, result.value, source, model);
  if (!stored.ok) return { ok: false, errors: [stored.error], warnings: result.warnings, storage: true };
  return { ok: true, proposal: stored.proposal, warnings: result.warnings };
}

async function storeProposal(
  ctx: AgentContext,
  value: ValidatedProposal,
  source: ProposalSource,
  model: string | null,
): Promise<{ ok: true; proposal: Proposal } | { ok: false; error: string }> {
  const { supabase, userId } = ctx.session;
  await supabase
    .from("agent_proposals")
    .update({ status: "superseded", decided_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("status", "pending");
  const { data, error } = await supabase
    .from("agent_proposals")
    .insert({ user_id: userId, source, model, summary: value.summary, changes: value.changes, status: "pending" })
    .select("id, summary, source, model, changes, created_at, expires_at")
    .single();
  if (error || !data) {
    const missing = error && ["42P01", "PGRST205"].includes(error.code);
    return {
      ok: false,
      error: missing
        ? "The agent_proposals table is missing. Run supabase/migrations/20261210_agent_proposals.sql."
        : "Couldn't store the proposal.",
    };
  }
  return { ok: true, proposal: data as Proposal };
}

/** The latest live proposal, so a reload brings it back. */
export async function getPendingProposal(session: Session): Promise<Proposal | null> {
  const { data, error } = await session.supabase
    .from("agent_proposals")
    .select("id, summary, source, model, changes, created_at, expires_at")
    .eq("user_id", session.userId)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return null;
  return (data as Proposal | null) ?? null;
}

/* ------------------------------------------------------------------ */
/* save_approved_plan_update (never offered to the model)               */
/* ------------------------------------------------------------------ */

export type SaveResult = { ok: true; applied: StoredChange[] } | { ok: false; error: string };

/**
 * Saves a proposal the person approved. Called only from the Approve action,
 * with `approvedByUser` set by that action. Checks, in order: the id; the
 * proposal is theirs, pending and not expired; it is claimed (pending →
 * applying) so a double press can't apply it twice; each goal is still
 * theirs and still exactly as it was when the suggestion was made; the new
 * values pass the same rules as the Plan screen. Then it updates the
 * commitments and records each change in adjustments.
 */
export async function saveApprovedPlanUpdate(
  session: Session,
  proposalId: string,
  approval: { approvedByUser: true },
): Promise<SaveResult> {
  if (approval?.approvedByUser !== true) return { ok: false, error: "This needs your approval." };
  if (!isUuid(proposalId)) return { ok: false, error: "Unknown suggestion." };
  const { supabase, userId } = session;
  const now = new Date().toISOString();

  const { data: row, error } = await supabase
    .from("agent_proposals")
    .select("id, user_id, status, changes, expires_at")
    .eq("id", proposalId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !row) return { ok: false, error: "Unknown suggestion." };
  if (row.status !== "pending") return { ok: false, error: "This suggestion was already decided." };
  if (Date.parse(row.expires_at) <= Date.parse(now)) {
    await supabase.from("agent_proposals").update({ status: "stale", decided_at: now }).eq("id", proposalId).eq("status", "pending");
    return { ok: false, error: "This suggestion has expired. Ask again." };
  }

  const changes = revalidateStored(row.changes);
  if (!changes) {
    await supabase.from("agent_proposals").update({ status: "failed", decided_at: now }).eq("id", proposalId);
    return { ok: false, error: "This suggestion isn't valid any more. Ask again." };
  }

  const { data: claimed } = await supabase
    .from("agent_proposals")
    .update({ status: "applying" })
    .eq("id", proposalId)
    .eq("user_id", userId)
    .eq("status", "pending")
    .select("id");
  if (!claimed?.length) return { ok: false, error: "This suggestion was already decided." };

  const ids = changes.map((c) => c.commitment_id);
  const { data: current } = await supabase
    .from("commitments")
    .select("id, user_id, phase, position, intention, goal, goal_minutes, backup, backup_minutes, slot, plan_version, days_per_week, source_id")
    .in("id", ids)
    .eq("user_id", userId)
    .is("archived_at", null);
  const byId = new Map(((current ?? []) as Commitment[]).map((c) => [c.id, c]));
  const stale = changes.some((ch) => {
    const c = byId.get(ch.commitment_id);
    return !c || !sameFields(planFieldsOf(c), ch.before);
  });
  if (stale) {
    await supabase.from("agent_proposals").update({ status: "stale", decided_at: now }).eq("id", proposalId);
    return { ok: false, error: "Your plan changed since this suggestion. Ask again." };
  }

  const applied: StoredChange[] = [];
  for (const ch of changes) {
    const a = ch.after;
    const { error: updateError } = await supabase
      .from("commitments")
      .update({
        goal: a.goal,
        goal_minutes: a.goal_minutes,
        backup: a.backup,
        backup_minutes: a.backup_minutes,
        slot: a.slot,
        plan_version: a.plan_version,
        days_per_week: a.days_per_week,
        updated_at: now,
      })
      .eq("id", ch.commitment_id)
      .eq("user_id", userId);
    if (updateError) {
      await supabase.from("agent_proposals").update({ status: "failed", decided_at: now }).eq("id", proposalId);
      return {
        ok: false,
        error: applied.length ? "Only part of this was saved. Check your plan, then ask again." : "Couldn't save this. Try again.",
      };
    }
    applied.push(ch);

    const b = ch.before;
    const fromMinutes = dailyMinutes(b);
    const toMinutes = dailyMinutes(a);
    const kind =
      b.plan_version === "goal" && a.plan_version === "backup" && b.goal === a.goal
        ? "use_backup"
        : toMinutes < fromMinutes
          ? "smaller"
          : "edit";
    await supabase.from("adjustments").insert({
      user_id: userId,
      commitment_id: ch.commitment_id,
      from_goal: b.plan_version === "backup" ? b.backup : b.goal,
      from_minutes: fromMinutes,
      to_goal: a.plan_version === "backup" ? a.backup : a.goal,
      to_minutes: toMinutes,
      kind,
    });
  }

  await supabase.from("agent_proposals").update({ status: "approved", decided_at: now }).eq("id", proposalId);
  return { ok: true, applied };
}

export async function rejectProposal(session: Session, proposalId: string): Promise<boolean> {
  if (!isUuid(proposalId)) return false;
  const { data } = await session.supabase
    .from("agent_proposals")
    .update({ status: "rejected", decided_at: new Date().toISOString() })
    .eq("id", proposalId)
    .eq("user_id", session.userId)
    .eq("status", "pending")
    .select("id");
  return !!data?.length;
}

/* ------------------------------------------------------------------ */
/* Tool definitions for the model                                       */
/* ------------------------------------------------------------------ */

export const MODEL_TOOLS: ToolDefinition[] = [
  {
    type: "function",
    function: {
      name: "get_user_plan",
      description:
        "Returns today's place in Ramadan, the person's setup (what they hoped to improve, minutes per day, responsibilities) and their current goals with ids, minutes, backups and time of day. Call this first.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "get_recent_check_ins",
      description:
        "Returns the person's real check-ins for the last N days (did it / part / backup / today was different, plus their own words if they wrote any) and rest days. If none exist it says so: never invent progress.",
      parameters: {
        type: "object",
        properties: { days: { type: "integer", minimum: 1, maximum: 30, description: "How many days back, default 14." } },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "analyze_plan",
      description:
        "Rule-based check of the plan: total minutes against the time available, backups that are too big for a hard day, goals crowded into one time of day, goals that have been hard lately. Pass what you understood from the person about their time and energy now.",
      parameters: {
        type: "object",
        properties: {
          available_minutes: { type: "integer", minimum: 1, maximum: 600, description: "Minutes a day they say they have now, if they said." },
          energy: { type: "string", enum: ["low", "medium", "high"], description: "Their energy now, if they said or it is clear." },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_plan_update",
      description:
        "Stores a suggested change for the person to approve or reject. It does NOT change their plan. Include only the fields that change for each goal, and a short reason they can read. Keep every goal (make it smaller rather than dropping it); backups must be small enough for the hardest day.",
      parameters: {
        type: "object",
        properties: {
          summary: { type: "string", description: "One or two plain sentences: what changes overall and why." },
          changes: {
            type: "array",
            minItems: 1,
            maxItems: 3,
            items: {
              type: "object",
              properties: {
                commitment_id: { type: "string", description: "An id from get_user_plan." },
                goal: { type: "string", description: "New wording of the goal, max 200 chars." },
                goal_minutes: { type: "integer", minimum: 1, maximum: 300 },
                backup: { type: "string", description: "The difficult-day version, max 200 chars." },
                backup_minutes: { type: "integer", minimum: 1, maximum: 300, description: "Must be no more than goal_minutes." },
                slot: { type: "string", enum: [...SLOTS] },
                plan_version: { type: "string", enum: ["goal", "backup"], description: "'backup' makes the difficult-day version the plan for now." },
                days_per_week: { type: "integer", minimum: 1, maximum: 7 },
                reason: { type: "string", description: "Why this change, in one sentence addressed to the person." },
              },
              required: ["commitment_id", "reason"],
              additionalProperties: false,
            },
          },
        },
        required: ["summary", "changes"],
        additionalProperties: false,
      },
    },
  },
];

export function toEnergy(value: unknown): Energy | null {
  return value === "low" || value === "medium" || value === "high" ? value : null;
}
