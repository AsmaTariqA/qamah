import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "@/lib/supabase/env";
import { DEMO_COOKIE } from "@/lib/ramadan-day";

/** Routes that need an account (or the /demo guest session). */
const PRIVATE = ["/prepare", "/today", "/plan", "/agent", "/letters", "/reflect", "/shawwal", "/account"];

/**
 * Keeps the Supabase session fresh on every request and sends signed-out
 * visitors on private routes to /login.
 */
export async function proxy(request: NextRequest) {
  const env = supabaseEnv();
  if (!env) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(toSet, headers) {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const signedIn = !!data?.claims?.sub;
  const guest = data?.claims?.is_anonymous === true;
  const path = request.nextUrl.pathname;

  // The demo date only belongs to the demo's guest session. If someone signs in
  // for real (or the guest session ends), drop the stale pin so their own
  // month, and the page without the demo strip, come back.
  if (!guest && request.cookies.has(DEMO_COOKIE)) {
    request.cookies.delete(DEMO_COOKIE);
    const next = NextResponse.next({ request });
    for (const cookie of response.cookies.getAll()) next.cookies.set(cookie);
    response.headers.forEach((value, key) => next.headers.set(key, value));
    next.cookies.delete(DEMO_COOKIE);
    response = next;
  }

  if (!signedIn && PRIVATE.some((p) => path === p || path.startsWith(`${p}/`))) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.search = `?next=${encodeURIComponent(path)}`;
    const redirect = NextResponse.redirect(login);
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw\\.js|icon|apple-icon|.*\\.(?:png|svg|jpg|jpeg|webp|ico)$).*)",
  ],
};
