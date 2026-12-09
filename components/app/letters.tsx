"use client";

import { useState, useTransition, type ReactNode } from "react";
import { openSelfLetter, receiveStrangerLetter, submitStrangerLetter } from "@/app/letters/actions";
import type { StrangerLetter } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Envelope } from "@/components/ui/seal";
import { Orbit } from "@/components/ui/orbit";
import { ErrorText } from "@/components/ui/layout";
import { Toast } from "@/components/ui/toast";
import { LetterModal } from "@/components/ui/letter-modal";

/** An opened letter: a soft parchment sheet, roomy type, signed in small type. */
export function LetterPaper({ body, signature }: { body: string; signature: string }) {
  return (
    <article className="rise-in on-surface flex flex-col gap-5 rounded-[24px] bg-parchment px-6 py-8 text-night md:px-8 md:py-10">
      <p className="t-letter whitespace-pre-wrap">{body}</p>
      <span className="t-meta text-muted-foreground">{signature}</span>
    </article>
  );
}

type Tone = "parchment" | "maroon" | "night";

const TONES: Record<Tone, string> = {
  parchment: "on-surface bg-parchment text-night",
  maroon: "on-maroon bg-maroon text-parchment",
  night: "bg-night text-parchment ring-1 ring-inset ring-parchment/20",
};

/** One letter card: a title, a quiet line, something to look at, and the next step. */
function LetterCard({
  tone,
  title,
  line,
  art,
  children,
  className = "",
}: {
  tone: Tone;
  title: string;
  line: string;
  art?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex flex-col gap-6 rounded-[28px] p-6 md:p-8 ${TONES[tone]} ${className}`}>
      {art && <div className="flex justify-center">{art}</div>}
      <div className="flex flex-col gap-1.5">
        <h2 className="t-heading">{title}</h2>
        <p className="t-ui text-muted-foreground">{line}</p>
      </div>
      {children}
    </section>
  );
}

/** The letter to the second-week self: sealed until it can open; opening reads it out of the envelope in a modal. */
export function SelfLetterCard({
  canOpen,
  initialBody,
  primary,
  compact = false,
  tone = "parchment",
  className = "",
}: {
  canOpen: boolean;
  initialBody: string | null;
  primary: boolean;
  compact?: boolean;
  tone?: Tone;
  className?: string;
}) {
  const [body, setBody] = useState(initialBody);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function open() {
    setError(null);
    if (body !== null) {
      setReading(true);
      return;
    }
    startTransition(async () => {
      const result = await openSelfLetter();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBody(result.body);
      setReading(true);
    });
  }

  const opened = body !== null;

  return (
    <LetterCard
      tone={tone}
      className={className}
      title="Your letter"
      line={
        opened
          ? "From your earlier self."
          : canOpen
            ? "From your earlier self."
            : "Opens in week two."
      }
      art={
        <button type="button" onClick={open} disabled={!canOpen || pending} aria-label="Open my letter" className="block w-full">
          <Envelope className={`mx-auto ${compact ? "max-w-[220px]" : "max-w-[280px]"}`} />
        </button>
      }
    >
      {reading && body !== null && (
        <LetterModal body={body} signature="From your earlier self" onClose={() => setReading(false)} />
      )}
      {canOpen && (
        <Button
          variant={primary && !opened ? "primary" : "secondary"}
          disabled={pending}
          onClick={open}
          arrow={!pending}
          className="self-start"
        >
          {pending ? "Breaking the seal…" : opened ? "Read it again" : "Open my letter"}
        </Button>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </LetterCard>
  );
}

/** The one letter from a stranger: it comes out of its envelope in a modal, and goes back in. */
export function StrangerLetterCard({
  initial,
  delivered,
  canReceive,
  tone = "parchment",
  art = false,
  className = "",
}: {
  initial: StrangerLetter | null;
  delivered: boolean;
  canReceive: boolean;
  tone?: Tone;
  art?: boolean;
  className?: string;
}) {
  const [letter, setLetter] = useState(initial);
  const [reading, setReading] = useState(false);
  const [empty, setEmpty] = useState(delivered && !initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function receive() {
    setError(null);
    if (letter) {
      setReading(true);
      return;
    }
    startTransition(async () => {
      const result = await receiveStrangerLetter();
      if (!result.ok) setError(result.error);
      else if (result.letter) {
        setLetter(result.letter);
        setReading(true);
      } else setEmpty(true);
    });
  }

  return (
    <LetterCard
      tone={tone}
      className={className}
      title="From a stranger"
      line={canReceive || letter ? "A few words for you." : "Arrives in week two."}
      art={
        art ? (
          <Orbit
            motif="letter"
            plate={tone === "maroon" ? "night" : "maroon"}
            size={220}
            label="No names"
            text="One letter, from someone walking the same road"
          />
        ) : undefined
      }
    >
      {reading && letter && (
        <LetterModal body={letter.letter_body} signature="From someone you'll never meet" onClose={() => setReading(false)} />
      )}
      {(canReceive || letter) &&
        (empty && !letter ? (
          <p className="t-ui">No letters available right now.</p>
        ) : (
          <Button variant="secondary" disabled={pending} onClick={receive} arrow={!pending} className="self-start">
            {pending ? "Opening…" : letter ? "Read it again" : "Read a letter"}
          </Button>
        ))}
      {error && <ErrorText>{error}</ErrorText>}
    </LetterCard>
  );
}

/** Write a letter for a stranger. A person reads it before anyone receives it. */
export function WriteStrangerLetter({
  tone = "parchment",
  className = "",
  onOpenChange,
}: {
  tone?: Tone;
  className?: string;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpenState] = useState(false);
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function setOpen(next: boolean) {
    setOpenState(next);
    onOpenChange?.(next);
  }

  function send() {
    setError(null);
    startTransition(async () => {
      const result = await submitStrangerLetter(body);
      if (result.ok) {
        setSent(true);
        setOpen(false);
      } else setError(result.error);
    });
  }

  return (
    <LetterCard tone={tone} className={className} title="Write to a stranger" line="Leave something kind.">
      {sent && <Toast>Your letter is sealed.</Toast>}
      {sent ? (
        <p className="t-body">Sealed.</p>
      ) : open ? (
        <>
          <div className="on-surface rounded-[20px] bg-parchment px-5 py-5 text-night">
            <textarea
              className="ruled t-letter min-h-56 w-full resize-y border-0 bg-transparent text-night placeholder:text-faint focus:outline-none"
              placeholder="To whoever reads this..."
              value={body}
              maxLength={2000}
              onChange={(e) => setBody(e.target.value)}
              aria-label="Letter for a stranger"
            />
          </div>
          <p className="t-meta text-muted-foreground">
            No names or contact details.
          </p>
          {error && <ErrorText>{error}</ErrorText>}
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" disabled={pending || !body.trim()} onClick={send} arrow={!pending}>
              {pending ? "Sealing…" : "Seal my letter"}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Not now
            </Button>
          </div>
        </>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)} arrow className="self-start">
          Write a letter
        </Button>
      )}
    </LetterCard>
  );
}
