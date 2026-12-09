"use server";

import { readArc } from "@/lib/arc";
import { runAgent } from "@/lib/agent/agent";
import { loadContext, rejectProposal, saveApprovedPlanUpdate } from "@/lib/agent/tools";
import type { AgentReply, ChatTurn, StoredChange } from "@/lib/agent/types";
import { cleanText } from "@/lib/agent/validate";
import { requireSession } from "@/lib/supabase/server";

type Fail = { ok: false; error: string };

/** One turn with Qamah Agent. Reads only the signed-in person's data; changes nothing. */
export async function askAgent(message: string, history: ChatTurn[]): Promise<({ ok: true } & AgentReply) | Fail> {
  const text = cleanText(message, 1000);
  if (!text) return { ok: false, error: "Write a few words first." };
  const safeHistory: ChatTurn[] = (Array.isArray(history) ? history : [])
    .filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.text === "string")
    .slice(-8)
    .map((t) => ({ role: t.role, text: cleanText(t.text, 1500) }));

  try {
    const session = await requireSession();
    const { arc } = await readArc();
    const ctx = await loadContext(session, arc);
    if (ctx.commitments.length === 0) return { ok: false, error: "Make your plan first, then come back." };
    const reply = await runAgent(ctx, text, safeHistory);
    return { ok: true, ...reply };
  } catch (e) {
    console.error("[agent] ask failed", e);
    return { ok: false, error: "Couldn't reach your plan. Try again." };
  }
}

/**
 * The person pressed Approve. This is the only path to
 * save_approved_plan_update; it re-checks everything on the server.
 */
export async function approveProposal(proposalId: string): Promise<{ ok: true; applied: StoredChange[] } | Fail> {
  try {
    const session = await requireSession();
    return await saveApprovedPlanUpdate(session, proposalId, { approvedByUser: true });
  } catch (e) {
    console.error("[agent] approve failed", e);
    return { ok: false, error: "Couldn't save this. Try again." };
  }
}

export async function dismissProposal(proposalId: string): Promise<{ ok: true } | Fail> {
  try {
    const session = await requireSession();
    await rejectProposal(session, proposalId);
    return { ok: true };
  } catch {
    return { ok: false, error: "Couldn't save this. Try again." };
  }
}
