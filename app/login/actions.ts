"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { syncStartCookie } from "@/lib/start";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "error"; message?: string };

/** Only same-site paths, so the sign-in can't bounce anyone elsewhere. */
export async function safeNext(next: FormDataEntryValue | string | null | undefined): Promise<string> {
  const value = typeof next === "string" ? next : "";
  return value.startsWith("/") && !value.startsWith("//") ? value : "/today";
}

/**
 * Finishes sign-in from Google's own popup (Google Identity Services code
 * client). The popup returns an auth code to this page, never via
 * supabase.co, so Google's account chooser names Qamah's domain. We trade
 * the code for Google's ID token here (the secret stays on the server),
 * then hand the token to Supabase. A first-time Google account gets a
 * Qamah account on the way; nothing else is asked.
 */
export async function signInWithGoogleCode(code: string, nextParam: string): Promise<LoginState> {
  const next = await safeNext(nextParam);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret || !code) return { status: "error", message: "Sign-in isn't set up yet." };

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: "Sign-in isn't set up yet." };

  let tokens: { id_token?: string; access_token?: string };
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        // The popup code client always uses this literal redirect URI.
        redirect_uri: "postmessage",
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    if (!res.ok) return { status: "error", message: "Google didn't confirm the sign-in. Try again." };
    tokens = await res.json();
  } catch {
    return { status: "error", message: "Couldn't reach Google. Try again." };
  }
  if (!tokens.id_token) return { status: "error", message: "Google didn't confirm the sign-in. Try again." };

  const { error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: tokens.id_token,
    access_token: tokens.access_token,
  });
  if (error) return { status: "error", message: "Sign-in didn't finish. Try again." };

  await syncStartCookie(supabase);
  redirect(next);
}

/**
 * Fallback when NEXT_PUBLIC_GOOGLE_CLIENT_ID isn't set (e.g. a fresh local
 * checkout): the Supabase redirect flow, back through /auth/callback.
 * Google names the supabase.co domain on this path.
 */
export async function signInWithGoogle(_prev: LoginState, form: FormData): Promise<LoginState> {
  const next = await safeNext(form.get("next"));

  const supabase = await createClient();
  if (!supabase) return { status: "error", message: "Sign-in isn't set up yet." };

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const origin = `${proto}://${host}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    return { status: "error", message: "Couldn't reach Google. Try again." };
  }
  redirect(data.url);
}
