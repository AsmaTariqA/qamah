import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { readArc } from "@/lib/arc";
import { hasPrepared } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";
import type { Arc } from "@/lib/ramadan-day";
import { ButtonLink } from "@/components/ui/button";
import { Orbit } from "@/components/ui/orbit";
import { STEP_ICONS } from "@/components/ui/step-icons";
import { ShellLoading } from "@/components/app/shell";
import { StackMotion } from "@/components/home/stack-motion";
import { SealDemo } from "@/components/home/demos";

export default function Home() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <Landing />
    </Suspense>
  );
}

type Visitor = { arc: Arc; signedIn: boolean; prepared: boolean };

/** Where "Begin preparing" goes for this visitor. */
function beginHref({ arc, signedIn, prepared }: Visitor): string {
  const late = arc.phase === "eid" || arc.phase === "after";
  if (!signedIn) return late ? "/login?next=/today" : "/login?next=/prepare";
  return prepared || late ? "/today" : "/prepare";
}

async function Landing() {
  const { arc } = await readArc();
  const session = await getSession();
  const signedIn = !!session && !session.isGuest;
  const prepared = signedIn ? await hasPrepared(session.supabase) : false;
  const visitor: Visitor = { arc, signedIn, prepared };
  const begin = beginHref(visitor);
  const beginLabel = signedIn && (prepared || arc.phase === "eid" || arc.phase === "after") ? "Go to today" : "Begin preparing";

  return (
    <StackMotion>
      <span data-progress aria-hidden="true" className="q-progress" />

      <header className="relative z-20 flex flex-wrap items-center justify-between gap-4 px-5 py-6 md:px-10">
        <Link href="/" className="wordmark text-[34px] leading-none">
          Qamah
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-6 font-label text-[16px] md:gap-8">
          <Link href="/#how" className="draw-line hidden py-2 sm:inline">
            How it works
          </Link>
          <Link href="/write" className="draw-line hidden py-2 sm:inline">
            Write to a stranger
          </Link>
          <Link href="/demo" className="draw-line py-2">
            Demo
          </Link>
          <Link href={signedIn ? "/today" : "/login"} className="draw-line py-2 font-semibold">
            {signedIn ? "Open Qamah" : "Sign in"}
          </Link>
        </nav>
      </header>

      <Hero arc={arc} begin={begin} beginLabel={beginLabel} />
      <Problem />
      <Philosophy />
      <HowItWorks />

      <Panel tone="parchment" id="letters">
        <PanelCopy
          title="Leave something for your future self."
          body="For the days you need a reminder."
          cta={{ href: begin, label: signedIn && prepared ? "Open my letter" : "Write my letter" }}
        />
        <div className="flex justify-center">
          <Orbit motif="letter" plate="maroon" size={320} label="Sealed now" text="Opens in week two" />
        </div>
      </Panel>

      <Panel tone="night" flip id="community">
        <PanelCopy
          title="A few words can reach someone."
          body="Write to a stranger. Get one back."
          cta={{ href: "/write", label: "Write to a stranger" }}
        />
        <div className="flex justify-center">
          <SealDemo />
        </div>
      </Panel>

      <Panel tone="maroon" id="after">
        <PanelCopy
          title="Carry something forward."
          body="Keep what mattered."
          cta={{ href: "/demo", label: "Explore Qamah" }}
        />
        <div className="flex justify-center">
          <Orbit motif="return" plate="night" size={320} label="After Ramadan" text="Tap: what drifted comes back" />
        </div>
      </Panel>

      <section className="relative z-10 bg-night px-3 pt-24 pb-6 md:px-4 md:pt-32">
        <div
          data-zoom
          className="on-surface mx-auto flex max-w-[1400px] flex-col items-start gap-8 rounded-[40px] bg-parchment px-7 py-16 md:px-16 md:py-24"
        >
          <h2 className="max-w-[16ch] font-display text-[clamp(32px,4.4vw,60px)] font-medium leading-[1.1]">
            Start with what you can sustain.
          </h2>
          <ButtonLink href={begin} variant="primary" size="lg" arrow>
            {beginLabel}
          </ButtonLink>
        </div>
      </section>

      <footer className="relative z-10 overflow-hidden bg-night px-5 pt-16 pb-12 md:px-10">
        <div className="relative mx-auto max-w-[1360px]">
          <span aria-hidden="true" className="absolute top-0 right-0 bottom-[12%] w-[50%] bg-maroon [clip-path:polygon(38%_0,100%_0,100%_100%,0_100%)]" />
          <p aria-hidden="true" className="relative py-[6vw] pl-[2vw]">
            <span className="wordmark relative inline-block pr-[0.12em] text-[clamp(96px,19vw,300px)] text-parchment">
              Qamah
            </span>
          </p>
        </div>
        <div className="mx-auto mt-10 flex max-w-[1360px] flex-wrap justify-between gap-4 t-ui text-faint">
          <span>Private by design</span>
        </div>
      </footer>
    </StackMotion>
  );
}

/**
 * The hero, from the Figma frame: the name in a large light serif on a night
 * plate that overlaps a maroon block bleeding off the right. The block drifts
 * a little slower than the page as you scroll.
 */
function Hero({ arc, begin, beginLabel }: { arc: Arc; begin: string; beginLabel: string }) {
  return (
    <section className="relative overflow-hidden pb-24 md:-mt-6 md:pb-32">
      <div className="relative mx-auto min-h-[min(60dvh,580px)] max-w-[1600px]">
        {/*
          The maroon block leans: its left edge runs on a diagonal from the top
          of the name down towards the headline and the first action below, so
          the eye travels the same way. It drifts a little as you scroll.
        */}
        <div
          aria-hidden="true"
          data-parallax="14"
          className="block-in absolute top-[6%] right-0 bottom-[10%] w-[60%] bg-maroon [clip-path:polygon(38%_0,100%_0,100%_100%,0_100%)] md:top-[8%] md:w-[56%]"
        />
        <p className="block-in absolute right-5 bottom-[10%] mb-5 t-meta text-parchment/80 md:right-10 md:mb-7">
          {meta(arc)}
        </p>
        <div className="relative flex min-h-[min(60dvh,580px)] items-center px-5 md:px-[8%]">
          <p aria-hidden="true" className="rise-in">
            <span className="wordmark inline-block py-[0.06em] pr-[0.1em] pl-[0.02em] text-[clamp(104px,21vw,340px)] text-parchment">
              Qamah
            </span>
          </p>
        </div>
      </div>

      <div className="mx-auto flex max-w-[1600px] flex-wrap items-start gap-x-16 gap-y-8 px-5 md:px-[8%]">
        <h1 className="min-w-0 flex-[1_1_380px] font-display text-[clamp(32px,4vw,54px)] leading-[1.08] font-medium">
          <span className="sr-only">Qamah: </span>
          Plan for your
          <br />
          weakest self.
        </h1>
        <div className="min-w-0 flex-[1_1_420px]">
          <p className="t-body max-w-[540px] text-[19px]">
            Most Ramadan goals fade. Qamah helps you keep going when things don&apos;t go to plan.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-5">
            <ButtonLink href={begin} variant="primary" size="lg" arrow>
              {beginLabel}
            </ButtonLink>
            <ButtonLink href="/demo" variant="link" arrow className="text-[17px]">
              Try the demo
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The problem, said once, lit word by word as it scrolls through. */
function Problem() {
  const words = "Your energy changes. Your schedule shifts. Your intentions deserve a plan that accounts for both.".split(" ");
  return (
    <section aria-labelledby="problem" className="px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto grid max-w-[1360px] gap-10 md:grid-cols-12">
        <div className="flex items-start gap-4 md:col-span-4">
          <span aria-hidden="true" className="mt-2 h-10 w-2.5 shrink-0 bg-maroon" />
          <h2 id="problem" className="font-display text-[clamp(24px,2.4vw,32px)] font-medium leading-[1.2]">
            What about the difficult days?
          </h2>
        </div>
        <p data-lit className="font-display text-[clamp(30px,4.2vw,58px)] leading-[1.15] font-medium md:col-span-8">
          {words.map((w, i) => (
            <span key={i} className="q-lit-word">
              {w}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

const PRINCIPLES = [
  {
    text: "Be realistic.",
    line: "For the energy you actually have.",
    tone: "on-surface bg-parchment text-night",
    shape: "md:mt-0",
  },
  {
    text: "Have a backup.",
    line: "A smaller version for hard days.",
    tone: "on-maroon bg-maroon text-parchment",
    shape: "md:mt-10",
  },
  {
    text: "Keep returning.",
    line: "Coming back is the practice.",
    tone: "bg-night text-parchment ring-1 ring-inset ring-parchment/25",
    shape: "md:mt-20",
  },
] as const;

/** Three principles. The one under the pointer comes forward; the others step back and blur. */
function Philosophy() {
  return (
    <section aria-labelledby="philosophy" className="px-5 pb-28 md:px-10 md:pb-36">
      <div className="mx-auto max-w-[1360px]">
        <h2 id="philosophy" data-wipe className="font-display text-[clamp(30px,3.8vw,50px)] font-medium leading-[1.15]">
          Make room for being human.
        </h2>
        <ul className="q-focus mt-12 grid gap-4 md:grid-cols-3 md:gap-5">
          {PRINCIPLES.map((p, i) => (
            <li
              key={p.text}
              tabIndex={0}
              className={`q-focus-item flex flex-col gap-10 rounded-[28px] p-7 outline-none md:p-8 ${p.tone} ${p.shape}`}
            >
              <span className="flex items-center gap-3">
                <span className="wordmark text-[48px] leading-none" aria-hidden="true">
                  {i + 1}
                </span>
                <span aria-hidden="true" className="h-[2px] flex-1 bg-current opacity-25" />
              </span>
              <span className="flex flex-col gap-3">
                <span className="font-display text-[clamp(26px,2.4vw,34px)] font-medium leading-[1.15]">{p.text}</span>
                <span className="t-body opacity-80">{p.line}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Each step: its name, one line about it, and a small piece of what you will actually see. */
const STEPS: { name: string; line: string; preview: ReactNode }[] = [
  {
    name: "Intention",
    line: "What you hope for.",
    preview: <p className="t-letter border-b-2 border-current/25 pb-2 opacity-80">I hope this Ramadan…</p>,
  },
  {
    name: "Your days",
    line: "The time you really have.",
    preview: <Chips items={["30 min", "Work", "Caring for others"]} />,
  },
  {
    name: "Goals",
    line: "Up to three.",
    preview: <Chips items={["Quran", "Taraweeh", "Kindness at home"]} />,
  },
  {
    name: "Daily plan",
    line: "Each with a backup.",
    preview: (
      <div className="flex flex-col gap-1.5 t-ui">
        <span className="font-semibold">Read one juz · 40 min</span>
        <span className="opacity-75">Backup: one page · 5 min</span>
      </div>
    ),
  },
  {
    name: "Letter",
    line: "Opens in week two.",
    preview: (
      <span className="flex items-center gap-3 t-ui">
        <span aria-hidden="true" className="grid size-9 place-content-center rounded-full bg-night font-display text-parchment">
          Q
        </span>
        To me, week two
      </span>
    ),
  },
];

function Chips({ items }: { items: string[] }) {
  return (
    <span className="flex flex-wrap gap-2">
      {items.map((t) => (
        <span key={t} className="t-meta rounded-full bg-wash-strong px-3 py-1.5">
          {t}
        </span>
      ))}
    </span>
  );
}

/**
 * Five steps in a row, each with its own icon. The section pins and the row
 * travels sideways as you scroll, with a line that fills.
 */
function StepIcon({ index }: { index: number }) {
  const Icon = STEP_ICONS[index];
  return <Icon size={30} />;
}

function HowItWorks() {
  return (
    <section
      id="how"
      data-hscroll
      aria-labelledby="how-title"
      className="relative flex scroll-mt-0 flex-col justify-center overflow-hidden py-20 md:min-h-dvh"
    >
      <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-end justify-between gap-6 px-5 md:px-10">
        <h2 id="how-title" className="max-w-[14ch] font-display text-[clamp(30px,3.8vw,50px)] font-medium leading-[1.15]">
          Five steps. One realistic plan.
        </h2>
        <span aria-hidden="true" className="hidden h-[3px] w-48 bg-wash-strong md:block">
          <span data-hscroll-fill className="block h-full origin-left bg-parchment" />
        </span>
      </div>
      <ol
        data-hscroll-track
        className="mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:thin] md:gap-5 md:px-10 md:pr-[30vw]"
      >
        {STEPS.map((s, i) => (
          <li
            key={s.name}
            className={`flex min-h-[300px] w-[80vw] max-w-[380px] shrink-0 snap-start flex-col gap-6 rounded-[28px] p-7 md:p-8 lg:w-[30vw] lg:max-w-[420px] ${
              i === 4 ? "on-maroon bg-maroon text-parchment" : i % 2 === 0 ? "on-surface bg-parchment text-night" : "bg-wash-strong"
            }`}
          >
            <span className="flex items-center justify-between">
              <span
                data-step-icon
                aria-hidden="true"
                className={`grid size-16 place-items-center rounded-full ${i === 4 ? "bg-night text-parchment" : "bg-maroon text-parchment"}`}
              >
                <StepIcon index={i} />
              </span>
              <span className="wordmark text-[64px] opacity-40">{i + 1}</span>
            </span>
            <span className="flex flex-col gap-2">
              <span className="font-display text-[clamp(24px,2.2vw,30px)] font-medium leading-[1.15]">{s.name}</span>
              <span className="t-ui opacity-80">{s.line}</span>
            </span>
            <div className="mt-auto rounded-2xl bg-wash p-4">{s.preview}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const TONES = {
  night: "bg-night text-parchment ring-1 ring-inset ring-parchment/15",
  parchment: "bg-parchment text-night on-surface",
  maroon: "bg-maroon text-parchment on-maroon",
} as const;

/** One closing panel: pins at the top while the next slides over it, so the page changes colour as you go. */
function Panel({
  tone,
  flip = false,
  id,
  children,
}: {
  tone: keyof typeof TONES;
  flip?: boolean;
  id: string;
  children: ReactNode;
}) {
  return (
    <section id={id} data-stack className="relative px-3 pb-3 md:px-4 md:pb-4">
      <div
        data-stack-inner
        className={`flex min-h-[calc(100dvh-24px)] items-center rounded-[40px] px-6 py-20 md:px-12 md:py-24 ${TONES[tone]}`}
      >
        <div
          className={`mx-auto grid w-full max-w-[1200px] items-center gap-14 md:grid-cols-2 md:gap-16 ${flip ? "md:[&>*:first-child]:order-2" : ""}`}
        >
          {children}
        </div>
      </div>
    </section>
  );
}

function PanelCopy({ title, body, cta }: { title: string; body: string; cta: { href: string; label: string } }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-8">
      <h2 data-wipe className="max-w-[14ch] font-display text-[clamp(32px,4vw,54px)] font-medium leading-[1.1]">
        {title}
      </h2>
      <p className="t-body max-w-[420px] text-[19px]">{body}</p>
      <ButtonLink href={cta.href} variant="primary" size="lg" arrow>
        {cta.label}
      </ButtonLink>
    </div>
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
