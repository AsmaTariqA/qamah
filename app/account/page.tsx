import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getStartOffset } from "@/lib/data";
import { startChoices, startOffsetOf } from "@/lib/ramadan-day";
import { getSession } from "@/lib/supabase/server";
import { AppShell, NoSession, PublicShell, ShellLoading } from "@/components/app/shell";
import { StartDatePicker } from "@/components/app/start-date";
import { deleteMyData, signOut } from "./actions";
import { ConfirmDelete } from "./confirm-delete";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const { arc } = await readArc();
  const session = await getSession();
  if (!session) {
    return (
      <PublicShell arc={arc}>
        <NoSession />
      </PublicShell>
    );
  }

  const prepared = !session.isGuest && (await getStartOffset(session.supabase)) !== null;

  return (
    <AppShell arc={arc}>
      <header className="flex flex-col gap-3">
        <p className="t-meta text-muted-foreground">Account</p>
        <h1 className="t-display">Your space.</h1>
        {session.isGuest && (
          <p className="t-body text-muted-foreground">Guest session.</p>
        )}
      </header>

      {/* An index, not a dashboard: one row per thing, opened in place or followed elsewhere. */}
      <ol className="flex max-w-4xl flex-col">
        <Row n={1} title="Personal information">
          <p className="t-body">{session.isGuest ? "Guest session. Nothing here is kept." : session.email}</p>
        </Row>
        <LinkRow n={2} title="Your intentions" href="/plan" />
        <LinkRow n={3} title="Saved letters" href="/letters" />
        <LinkRow n={4} title="Reflections" href="/reflect" />
        <Row n={5} title="Privacy">
          <ul className="t-ui flex list-disc flex-col gap-1.5 pl-5">
            <li>Only you can see your data.</li>
            <li>Letters carry no names.</li>
            <li>No streaks or rankings.</li>
          </ul>
          {!session.isGuest && (
            <div className="flex flex-col gap-3 pt-2">
              <p className="t-ui text-muted-foreground">
                Delete everything. This can&apos;t be undone.
              </p>
              <ConfirmDelete action={deleteMyData} />
            </div>
          )}
        </Row>
        <Row n={6} title="Settings">
          {prepared ? (
            <>
              <StartDatePicker choices={startChoices()} value={startOffsetOf(arc)} />
            </>
          ) : (
            <p className="t-ui text-muted-foreground">Nothing here yet.</p>
          )}
        </Row>
        <li className="border-t-2 border-rule py-6">
          <form action={signOut}>
            <button
              type="submit"
              className="group/button flex w-full items-center gap-6 text-left font-display text-[clamp(22px,2.4vw,30px)] font-medium"
            >
              <span className="wordmark w-10 text-[40px] leading-none text-faint" aria-hidden="true">
                7
              </span>
              <span className="draw-line">{session.isGuest ? "End the demo" : "Sign out"}</span>
              <span aria-hidden="true" className="arrow-spring ml-auto">
                →
              </span>
            </button>
          </form>
        </li>
      </ol>
    </AppShell>
  );
}

function Row({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="border-t-2 border-rule">
      <details className="group py-6">
        <summary className="flex cursor-pointer list-none items-center gap-6 font-display text-[clamp(22px,2.4vw,30px)] font-medium [&::-webkit-details-marker]:hidden">
          <span className="wordmark w-10 text-[40px] leading-none text-faint" aria-hidden="true">
            {n}
          </span>
          <span>{title}</span>
          <span aria-hidden="true" className="ml-auto text-[24px] transition-transform duration-300 group-open:rotate-45">
            +
          </span>
        </summary>
        <div className="rise-in flex flex-col gap-3 pt-6 pl-16">{children}</div>
      </details>
    </li>
  );
}

function LinkRow({ n, title, href }: { n: number; title: string; href: string }) {
  return (
    <li className="border-t-2 border-rule">
      <Link href={href} className="group/button flex items-center gap-6 py-6 font-display text-[clamp(22px,2.4vw,30px)] font-medium">
        <span className="wordmark w-10 text-[40px] leading-none text-faint" aria-hidden="true">
          {n}
        </span>
        <span className="draw-line">{title}</span>
        <span aria-hidden="true" className="arrow-spring ml-auto">
          →
        </span>
      </Link>
    </li>
  );
}
