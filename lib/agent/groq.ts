import "server-only";

/**
 * Groq's free, OpenAI-compatible chat API, called from the server only.
 * The key is read from NEXT_PUBLIC_GROQ_API_KEY (or NEXT_PUBLIC_GROQ_API_KEY, the name already in
 * .env.local) and never reaches the browser.
 *
 * Failures are typed so the agent can fall back: rate limits (429) wait once
 * if Groq asks for a short pause, then move to the next model; timeouts, 5xx,
 * unknown or retired models and malformed tool calls also move on. A rejected
 * key stops at once.
 */

const ENDPOINT = `${(process.env.GROQ_BASE_URL ?? "https://api.groq.com/openai/v1").replace(/\/$/, "")}/chat/completions`;
const DEFAULT_MODELS = ["openai/gpt-oss-120b", "llama-3.3-70b-versatile", "openai/gpt-oss-20b"];
const TIMEOUT_MS = 25_000;

export type ToolCall = { id: string; type: "function"; function: { name: string; arguments: string } };

export type GroqMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

export type ToolDefinition = {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
};

export type GroqFailure = "no_key" | "auth" | "rate_limit" | "unavailable" | "timeout" | "bad_request";

export class GroqError extends Error {
  constructor(
    public kind: GroqFailure,
    message: string,
  ) {
    super(message);
    this.name = "GroqError";
  }
}

export function groqKey(): string | null {
  return process.env.NEXT_PUBLIC_GROQ_API_KEY?.trim() || process.env.NEXT_PUBLIC_GROQ_API_KEY?.trim() || null;
}

export function groqModels(): string[] {
  const configured = (process.env.GROQ_MODEL ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return configured.length ? configured : DEFAULT_MODELS;
}

type Completion = { message: { role: "assistant"; content: string | null; tool_calls?: ToolCall[] }; model: string };

async function callOnce(model: string, messages: GroqMessage[], tools: ToolDefinition[] | undefined, key: string): Promise<Completion> {
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages,
        ...(tools?.length ? { tools, tool_choice: "auto", parallel_tool_calls: false } : {}),
        temperature: 0.3,
        max_completion_tokens: 1800,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (e) {
    const name = (e as Error)?.name;
    if (name === "TimeoutError" || name === "AbortError") throw new GroqError("timeout", `${model} timed out`);
    throw new GroqError("unavailable", `Network error reaching Groq`);
  }

  if (!res.ok) {
    let code = "";
    try {
      const body = (await res.json()) as { error?: { code?: string; message?: string } };
      code = body.error?.code ?? "";
    } catch {
      // Non-JSON error body.
    }
    if (res.status === 401 || res.status === 403) throw new GroqError("auth", "Groq rejected the API key");
    if (res.status === 429) {
      const wait = Number(res.headers.get("retry-after"));
      const err = new GroqError("rate_limit", `${model} is rate limited`);
      (err as GroqError & { retryAfter?: number }).retryAfter = Number.isFinite(wait) ? wait : undefined;
      throw err;
    }
    if (res.status === 400 && code !== "tool_use_failed") throw new GroqError("bad_request", `${model}: ${code || "bad request"}`);
    // 400 tool_use_failed, 404 model_not_found / decommissioned, 413, 5xx: try another model.
    throw new GroqError("unavailable", `${model}: ${res.status} ${code}`.trim());
  }

  const data = (await res.json()) as { choices?: { message?: Completion["message"] }[]; model?: string };
  const message = data.choices?.[0]?.message;
  if (!message) throw new GroqError("unavailable", `${model} returned no message`);
  return { message, model: data.model ?? model };
}

/**
 * One chat completion, trying each configured model in turn. `prefer` is
 * tried first (the model that answered earlier in this conversation turn).
 */
export async function groqChat(
  messages: GroqMessage[],
  tools?: ToolDefinition[],
  prefer?: string,
): Promise<Completion> {
  const key = groqKey();
  if (!key) throw new GroqError("no_key", "No Groq API key is set");

  const models = groqModels();
  const order = prefer && models.includes(prefer) ? [prefer, ...models.filter((m) => m !== prefer)] : models;
  let last: GroqError = new GroqError("unavailable", "No model answered");

  for (const model of order) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await callOnce(model, messages, tools, key);
      } catch (e) {
        if (!(e instanceof GroqError)) throw e;
        last = e;
        if (e.kind === "auth" || e.kind === "no_key") throw e;
        const retryAfter = (e as GroqError & { retryAfter?: number }).retryAfter;
        // A short, explicit pause from Groq: wait once on the same model.
        if (e.kind === "rate_limit" && attempt === 0 && retryAfter !== undefined && retryAfter <= 3) {
          await new Promise((r) => setTimeout(r, retryAfter * 1000 + 250));
          continue;
        }
        break;
      }
    }
  }
  throw last;
}
