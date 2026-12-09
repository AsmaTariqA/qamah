"use client";

import { useState } from "react";
import type { StrangerLetter } from "@/lib/types";
import { ButtonLink } from "@/components/ui/button";
import { SelfLetterCard, StrangerLetterCard, WriteStrangerLetter } from "@/components/app/letters";

/**
 * The three letters, each its own colour and shape: yours (parchment, the
 * envelope), a stranger's (maroon, the layered circles) and one you write
 * (night). Pointing at one brings it forward and softens the others
 * (`.q-focus`); while you write, the effect stands down.
 */
export function LettersBoard({
  self,
  stranger,
}: {
  self: { canOpen: boolean; body: string | null; exists: boolean };
  stranger: { initial: StrangerLetter | null; delivered: boolean; canReceive: boolean };
}) {
  const [writing, setWriting] = useState(false);
  return (
    <div className={`grid items-start gap-4 lg:grid-cols-12 ${writing ? "" : "q-focus"}`}>
      <div className="q-focus-item lg:col-span-5">
        {self.exists ? (
          <SelfLetterCard canOpen={self.canOpen} initialBody={self.body} primary={self.canOpen && self.body === null} />
        ) : (
          <section className="on-surface flex flex-col gap-4 rounded-[28px] bg-parchment p-6 text-night md:p-8">
            <h2 className="t-heading">Your letter</h2>
            <p className="t-ui text-muted-foreground">Written while you prepare.</p>
            <ButtonLink href="/prepare" variant="secondary" arrow className="self-start">
              Write my letter
            </ButtonLink>
          </section>
        )}
      </div>
      <div className="q-focus-item lg:col-span-4 lg:mt-16">
        <StrangerLetterCard
          initial={stranger.initial}
          delivered={stranger.delivered}
          canReceive={stranger.canReceive}
          tone="maroon"
          art
        />
      </div>
      <div className={`q-focus-item lg:mt-32 ${writing ? "lg:col-span-12 lg:mt-0" : "lg:col-span-3"}`}>
        <WriteStrangerLetter tone="night" onOpenChange={setWriting} />
      </div>
    </div>
  );
}

export function LettersHeader() {
  return (
    <header className="flex flex-col gap-3">
      <p className="t-meta text-muted-foreground">Letters</p>
      <h1 className="t-display max-w-[18ch]">Some things are worth writing down.</h1>
    </header>
  );
}
