import { Suspense, type ReactNode } from "react";
import { readArc } from "@/lib/arc";
import { hasPrepared } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import type { Arc } from "@/lib/ramadan-day";
import { ButtonLink } from "@/components/ui/button";
import { sectionNumber } from "@/components/ui/layout";
import { Envelope } from "@/components/ui/seal";
import { PublicShell, ShellLoading } from "@/components/app/shell";

export default function Home() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <Landing />
    </Suspense>
  );
}

async function Landing() {
  const { arc } = await readArc();
  const session = await getSession();
  const signedIn = !!session && !session.isGuest;
  const prepared = signedIn ? await hasPrepared(session.supabase) : false;

  return (
    <PublicShell arc={arc} signedIn={signedIn}>
      <section className="grid items-center gap-12 py-8 md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)] lg:gap-16 lg:py-20">
        <div className="flex flex-col gap-6">
          <p className="w-fit rounded-full bg-wash-strong px-3 py-1 t-meta text-ink">{meta(arc)}</p>
          <h1 className="t-display max-w-2xl">Plan for your weakest self.</h1>
          <p className="t-body max-w-xl text-muted-foreground">
            Most Ramadan goals don&apos;t fail on the first day. They thin out in the second week, and fade the day
            after Eid. Qamah helps you keep going when motivation and circumstances change.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {signedIn ? (
              <>
                <Next arc={arc} signedIn={signedIn} prepared={prepared} />
                <ButtonLink href="/demo" variant="secondary">
                  Try the demo
                </ButtonLink>
              </>
            ) : (
              <>
                <ButtonLink href="/demo" variant="primary" arrow>
                  See a whole Ramadan in two minutes
                </ButtonLink>
                <Next arc={arc} signedIn={signedIn} prepared={prepared} secondary />
              </>
            )}
          </div>
        </div>
        <div className="flex justify-center lg:justify-end">
          <Envelope className="max-w-[360px]" />
        </div>
      </section>

      <section id="how" className="flex scroll-mt-8 flex-col gap-8 border-t border-rule py-14 md:py-20">
        <div className="flex max-w-2xl flex-col gap-3">
          <p className="t-meta text-muted-foreground">How it works</p>
          <h2 className="t-heading">Before, during, and after the month.</h2>
        </div>
        <ol className="grid border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
          <Point n={1} title="Prepare">
            Say what you hope for and how much time you really have. Set a few goals, each with a smaller backup, and
            seal a letter to yourself for week two.
          </Point>
          <Point n={2} title="Practise and adapt">
            Check in each day. When a goal gets hard, Qamah offers a smaller version instead of letting it go.
          </Point>
          <Point n={3} title="Reflect">
            At the end, look back at what you kept, what mattered, and what was too much.
          </Point>
          <Point n={4} title="Continue">
            Carry a few habits into ordinary days, and keep checking in, privately.
          </Point>
        </ol>
      </section>

      <section className="flex flex-col gap-10 border-t border-rule py-14 md:py-20">
        <div className="flex max-w-2xl flex-col gap-4">
          <p className="t-meta text-muted-foreground">Private by design</p>
          <h2 className="t-heading">Nobody here knows who you are.</h2>
          <p className="t-body text-muted-foreground">
            No profiles, usernames or followers, and nothing that compares you with anyone. Qamah counts the times you
            come back, not streaks. Once in the month, a letter arrives from a stranger who walked the same road. It
            carries no name, and neither does yours.
          </p>
          <div className="pt-2">
            <ButtonLink href="/write" variant="secondary" arrow>
              Write a letter to a stranger
            </ButtonLink>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

function meta(arc: Arc): string {
  switch (arc.phase) {
    case "before":
      return `Ramadan begins in ${arc.daysUntil} ${arc.daysUntil === 1 ? "day" : "days"}`;
    case "ramadan":
      return `Day ${arc.day} of Ramadan`;
    case "eid":
      return "Eid Mubarak";
    case "after":
      return "After Ramadan";
  }
}

function Next({
  arc,
  signedIn,
  prepared,
  secondary = false,
}: {
  arc: Arc;
  signedIn: boolean;
  prepared: boolean;
  secondary?: boolean;
}) {
  const late = arc.phase === "eid" || arc.phase === "after";
  if (!signedIn) {
    return (
      <ButtonLink
        href={late ? "/login?next=/today" : "/login?next=/prepare"}
        variant={secondary ? "secondary" : "primary"}
        arrow={!secondary}
      >
        {late ? "Sign in" : "Begin preparing"}
      </ButtonLink>
    );
  }
  if (!prepared && !late) {
    return (
      <ButtonLink href="/prepare" variant="primary" arrow>
        Begin preparing
      </ButtonLink>
    );
  }
  return (
    <ButtonLink href="/today" variant="primary" arrow>
      Go to today
    </ButtonLink>
  );
}

/** A numbered step: a big figure, a title, a line. Columns divided by hairlines, no boxes. */
function Point({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 border-b border-rule py-8 sm:pr-8 lg:border-b-0 lg:border-l lg:px-6 lg:first:border-l-0 lg:first:pl-0">
      <span className="t-figure text-[56px] text-ink/15">{sectionNumber(n)}</span>
      <h3 className="t-title">{title}</h3>
      <p className="t-ui text-muted-foreground">{children}</p>
    </li>
  );
}
