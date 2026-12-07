import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

/** Server Supabase client for Server Components, Server Actions and Route Handlers. */
export async function createClient(): Promise<SupabaseClient | null> {
  const env = supabaseEnv();
  if (!env) return null;
  const cookieStore = await cookies();
  return createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(toSet) {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // The proxy refreshes the session on every request instead.
        }
      },
    },
  });
}

export type Session = {
  supabase: SupabaseClient;
  userId: string;
  /** True for the /demo guest session. */
  isGuest: boolean;
  /** Only ever shown back to the person themselves. */
  email: string | null;
};

/** The signed-in session, or null when signed out or Supabase isn't configured. */
export async function getSession(): Promise<Session | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return {
    supabase,
    userId: claims.sub,
    isGuest: claims.is_anonymous === true,
    email: typeof claims.email === "string" && claims.email ? claims.email : null,
  };
}

/** Like getSession(), but throws inside Server Actions where a session is required. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) throw new Error("Not signed in.");
  return session;
}
