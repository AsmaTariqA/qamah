import Link from "next/link";
import type { ReactNode } from "react";
import type { Arc } from "@/lib/ramadan-day";
import { ArcTint } from "@/components/arc-tint";
import { ButtonLink } from "@/components/ui/button";
import { SidebarNav, TabBar, TopNav } from "./nav";

/** Maps the arc to the paper tint set on <html data-arc>. */
export function arcTint(arc: Arc | null): string {
  if (!arc) return "before";
  if (arc.phase === "ramadan") return arc.lastTen ? "last-ten" : "ramadan";
  return arc.phase;
}

/** Where we are in the arc, in a few words. */
export function arcLabel(arc: Arc): { primary: string; secondary: string } {
  switch (arc.phase) {
    case "before":
      return { primary: `${arc.daysUntil} ${arc.daysUntil === 1 ? "day" : "days"} to go`, secondary: "Before Ramadan" };
    case "ramadan":
      return { primary: `Day ${arc.day} of ${arc.length}`, secondary: arc.lastTen ? "The last ten nights" : "Ramadan" };
    case "eid":
      return { primary: "Eid al-Fitr", secondary: "Eid Mubarak" };
    case "after":
      return {
        primary: `${arc.daysSinceEid} ${arc.daysSinceEid === 1 ? "day" : "days"} since Eid`,
        secondary: "After Ramadan",
      };
  }
}

function Wordmark() {
  return (
    <Link href="/" className="font-serif text-[22px] leading-none tracking-tight text-ink">
      Qamah
    </Link>
  );
}

/** The month as a thin line: how far through Ramadan, with today marked in seal. */
function MonthLine({ arc }: { arc: Arc }) {
  if (arc.phase !== "ramadan" || arc.day === null) return null;
  const pct = ((arc.day - 0.5) / arc.length) * 100;
  return (
    <div className="relative mt-3 h-1 rounded-full bg-wash-strong" aria-hidden="true">
      <div className="absolute inset-y-0 left-0 rounded-full bg-ink/30" style={{ width: `${pct}%` }} />
      <div className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-seal" style={{ left: `${pct}%` }} />
    </div>
  );
}

/**
 * The signed-in app: a 256px sidebar on desktop, a top bar with inline
 * links on tablets, and a bottom tab bar on phones. Content is fluid,
 * capped at 1200px.
 */
export function AppShell({ arc, children }: { arc: Arc; children: ReactNode }) {
  const label = arcLabel(arc);
  return (
    <div className="flex min-h-dvh flex-1">
      <ArcTint tint={arcTint(arc)} />

      <aside className="sticky top-0 hidden h-dvh w-64 flex-none flex-col gap-8 border-r border-rule px-4 py-6 lg:flex">
        <div className="px-3">
          <Wordmark />
        </div>
        <div className="mx-3 flex flex-col gap-0.5">
          <span className="t-meta text-seal">{label.primary}</span>
          <span className="t-ui text-muted">{label.secondary}</span>
          <MonthLine arc={arc} />
        </div>
        <SidebarNav />
        <p className="mt-auto px-3 t-meta text-faint">Private to you. Nothing here is shared.</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-rule bg-paper/95 px-5 backdrop-blur-sm md:px-8 lg:hidden">
          <Wordmark />
          <TopNav />
          <span className="t-meta text-seal md:hidden">{label.primary}</span>
        </header>

        <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-10 px-5 pt-8 pb-28 md:px-8 md:pt-10 md:pb-16 lg:px-12 lg:pt-12">
          {children}
        </main>
      </div>

      <TabBar />
    </div>
  );
}

/** Public pages: landing, sign-in, demo. */
export function PublicShell({
  arc,
  children,
  signedIn = false,
}: {
  arc: Arc | null;
  children: ReactNode;
  signedIn?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <ArcTint tint={arcTint(arc)} />
      <header className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 md:px-8 lg:px-12">
        <Wordmark />
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link href="/#how" className="hidden h-9 items-center rounded-[var(--radius-control)] px-3 text-[14px] text-muted hover:text-ink sm:flex">
            How it works
          </Link>
          <Link href="/demo" className="flex h-9 items-center rounded-[var(--radius-control)] px-3 text-[14px] text-muted hover:text-ink">
            Demo
          </Link>
          {signedIn ? (
            <ButtonLink href="/today" variant="secondary" size="sm">
              Open Qamah
            </ButtonLink>
          ) : (
            <ButtonLink href="/login" variant="secondary" size="sm">
              Sign in
            </ButtonLink>
          )}
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col px-5 pt-6 pb-16 md:px-8 lg:px-12">
        {children}
      </main>
      <footer className="mx-auto w-full max-w-[1200px] px-5 pb-10 md:px-8 lg:px-12">
        <div className="flex flex-col gap-2 border-t border-rule pt-6 t-ui text-muted sm:flex-row sm:justify-between">
          <span>Qamah. Plan for your weakest self.</span>
          <span>No profiles, no streaks, no comparison.</span>
        </div>
      </footer>
    </div>
  );
}

/** Suspense fallback with the shell's proportions, so nothing jumps. */
export function ShellLoading() {
  return (
    <div className="flex min-h-dvh flex-1">
      <aside className="hidden w-64 flex-none border-r border-rule lg:block" />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-4 px-5 pt-12 md:px-8 lg:px-12">
        <div className="h-4 w-32 rounded bg-wash-strong" />
        <div className="h-12 w-2/3 max-w-xl rounded bg-wash-strong" />
      </main>
    </div>
  );
}

/** Shown when signed out or Supabase isn't connected. */
export function NoSession() {
  return (
    <div className="flex max-w-xl flex-col items-start gap-4">
      <h1 className="t-heading">Your notebook is closed.</h1>
      <p className="t-body text-muted">You may be signed out, or Supabase isn&apos;t connected yet.</p>
      <ButtonLink href="/login" variant="primary">
        Sign in
      </ButtonLink>
    </div>
  );
}
