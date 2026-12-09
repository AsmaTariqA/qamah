import { Suspense } from "react";
import type { Metadata } from "next";
import { readArc } from "@/lib/arc";
import { getSession } from "@/lib/supabase/server";
import { PageHeader, SectionTitle, sectionNumber } from "@/components/ui/layout";
import { PublicShell, ShellLoading } from "@/components/app/shell";
import { WriteForm } from "./write-form";

export const metadata: Metadata = {
  title: "Write to a stranger",
  description:
    "In the second week of Ramadan, someone opens a letter from a stranger. Write the one you'd want to read. No names, no account.",
  openGraph: {
    title: "Write to a stranger this Ramadan",
    description: "One anonymous letter for someone's hardest week of Ramadan. No names, no account.",
  },
};

const PROMPTS = [
  "What got you through a hard day of fasting?",
  "What do you wish someone had told you in the second week?",
  "A dua, a verse or a small habit that brought you back.",
];

export default function WritePage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <WriteContent />
    </Suspense>
  );
}

async function WriteContent() {
  const { arc } = await readArc();
  const session = await getSession();
  const signedIn = !!session && !session.isGuest;

  return (
    <PublicShell arc={arc} signedIn={signedIn}>
      <div className="grid gap-12 py-8 md:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:gap-16">
        <div className="flex flex-col gap-10">
          <PageHeader
            meta="Write to a stranger"
            title="Write to someone you'll never meet"
            description={
              <>
                <p>Someone will open it in their hardest week. No names, no account.</p>
              </>
            }
          />
          <WriteForm />
        </div>

        <aside className="flex flex-col gap-6 lg:pt-24">
          <SectionTitle meta="If you're not sure what to say">A place to start</SectionTitle>
          <ol className="flex flex-col gap-4 border-t border-rule pt-4">
            {PROMPTS.map((p, i) => (
              <li key={p} className="flex items-start gap-4">
                <span className="t-meta w-6 flex-none pt-1 text-faint">{sectionNumber(i + 1)}</span>
                <span className="t-body">{p}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </PublicShell>
  );
}
