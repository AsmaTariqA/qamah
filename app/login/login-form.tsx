"use client";

import Script from "next/script";
import { useActionState, useRef, useState, useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/layout";
import { signInWithGoogle, signInWithGoogleCode, type LoginState } from "./actions";

const initial: LoginState = { status: "idle" };
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/** The slice of Google Identity Services' code client that we use. */
type CodeResponse = { code?: string; state?: string; error?: string };
type CodeClient = { requestCode: () => void };
type GoogleOAuth2 = {
  initCodeClient: (config: {
    client_id: string;
    scope: string;
    ux_mode: "popup";
    select_account?: boolean;
    state?: string;
    callback: (response: CodeResponse) => void;
    error_callback?: (error: { type: string }) => void;
  }) => CodeClient;
};
declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2 } };
  }
}

export function LoginForm({ next }: { next: string }) {
  return GOOGLE_CLIENT_ID ? <GooglePopupSignIn clientId={GOOGLE_CLIENT_ID} next={next} /> : <RedirectSignIn next={next} />;
}

/**
 * Google's own popup (no redirect through supabase.co), so the account
 * chooser names this site. Same button as before; only the plumbing differs.
 */
function GooglePopupSignIn({ clientId, next }: { clientId: string; next: string }) {
  const client = useRef<CodeClient | null>(null);
  const expectedState = useRef("");
  const [ready, setReady] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finishing, startFinishing] = useTransition();

  function setUp() {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2 || client.current) return;
    expectedState.current = crypto.randomUUID();
    client.current = oauth2.initCodeClient({
      client_id: clientId,
      scope: "openid email profile",
      ux_mode: "popup",
      select_account: true,
      state: expectedState.current,
      callback: (response) => {
        setOpening(false);
        if (!response.code || response.error || response.state !== expectedState.current) {
          setError("Sign-in didn't finish. Try again.");
          return;
        }
        const code = response.code;
        startFinishing(async () => {
          const result = await signInWithGoogleCode(code, next);
          if (result?.status === "error") setError(result.message ?? "Sign-in didn't finish. Try again.");
        });
      },
      error_callback: () => setOpening(false),
    });
    setReady(true);
  }

  function open() {
    setError(null);
    if (!client.current) return;
    setOpening(true);
    // Must run inside the click, or browsers block the popup.
    client.current.requestCode();
  }

  const busy = !ready || opening || finishing;

  return (
    <div className="flex flex-col gap-4">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={setUp} />
      <button type="button" onClick={open} disabled={busy} className={buttonClass("secondary", "md", "w-full")}>
        <GoogleMark />
        {finishing ? "Signing you in…" : opening ? "Opening Google…" : "Continue with Google"}
      </button>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

/** Fallback when the Google client ID isn't configured: Supabase's redirect flow. */
function RedirectSignIn({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signInWithGoogle, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="next" value={next} />
      <button type="submit" disabled={pending} className={buttonClass("secondary", "md", "w-full")}>
        <GoogleMark />
        {pending ? "Opening Google…" : "Continue with Google"}
      </button>
      {state.status === "error" && <ErrorText>{state.message}</ErrorText>}
    </form>
  );
}

/** Google's "G", in its own colours, as their sign-in guidelines ask. */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
