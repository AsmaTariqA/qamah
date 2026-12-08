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
    <Link href="/" className="font-label text-[20px] leading-none font-semibold tracking-[-0.03em] text-ink">
      Qamah<span className="text-seal">.</span>
    </Link>
  );
}

/** Where we are, as type: a large figure over a small caption. */
function ArcFigure({ arc }: { arc: Arc }) {
  const label = arcLabel(arc);
  let figure = "Eid";
  let unit = "";
  if (arc.phase === "ramadan") {
    figure = String(arc.day);
    unit = `of ${arc.length}`;
  } else if (arc.phase === "before") {
    figure = String(arc.daysUntil);
    unit = arc.daysUntil === 1 ? "day to go" : "days to go";
  } else if (arc.phase === "after") {
    figure = String(arc.daysSinceEid);
    unit = arc.daysSinceEid === 1 ? "day since Eid" : "days since Eid";
  }
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-card)] bg-surface px-4 py-4">
      <span className="t-meta text-muted-foreground">{label.secondary}</span>
      <span className="flex items-baseline gap-1.5">
        <span className="t-figure text-[44px] text-ink">{figure}</span>
        {unit && <span className="t-meta text-muted-foreground">{unit}</span>}
      </span>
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

      <aside className="sticky top-0 hidden h-dvh w-64 flex-none flex-col gap-6 border-r border-rule px-3 py-6 lg:flex">
        <div className="px-4">
          <Wordmark />
        </div>
        <ArcFigure arc={arc} />
        <SidebarNav />
        <p className="mt-auto px-4 t-meta text-faint">Private to you. Nothing here is shared.</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-rule bg-paper/95 px-5 backdrop-blur-sm md:px-8 lg:hidden">
          <Wordmark />
          <TopNav />
          <span className="rounded-full bg-wash-strong px-3 py-1 t-meta text-ink md:hidden">{label.primary}</span>
        </header>

        <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-10 px-5 pt-8 pb-32 md:px-8 md:pt-10 md:pb-16 lg:px-12 lg:pt-12">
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
          <Link href="/#how" className="hidden h-9 items-center rounded-full px-3.5 font-label text-[13.5px] font-medium text-muted-foreground hover:bg-wash-strong hover:text-ink sm:flex">
            How it works
          </Link>
          <Link href="/demo" className="flex h-9 items-center rounded-full px-3.5 font-label text-[13.5px] font-medium text-muted-foreground hover:bg-wash-strong hover:text-ink">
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
        <div className="flex flex-col gap-2 border-t border-rule pt-6 t-ui text-muted-foreground sm:flex-row sm:justify-between">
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
      <p className="t-body text-muted-foreground">You may be signed out, or Supabase isn&apos;t connected yet.</p>
      <ButtonLink href="/login" variant="primary">
        Sign in
      </ButtonLink>
    </div>
  );
}
