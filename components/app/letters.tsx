"use client";

import { useState, useTransition } from "react";
import { openSelfLetter, receiveStrangerLetter, submitStrangerLetter } from "@/app/letters/actions";
import type { StrangerLetter } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Envelope } from "@/components/ui/seal";
import { Card, ErrorText } from "@/components/ui/layout";
import { Textarea } from "@/components/ui/form";

/** An opened letter: a deckled paper card, italic serif, signed in small type. */
export function LetterPaper({ body, signature }: { body: string; signature: string }) {
  return (
    <article className="deckle rise-in flex flex-col gap-5 bg-surface px-6 py-8 md:px-8 md:py-10">
      <p className="t-letter whitespace-pre-wrap">{body}</p>
      <span className="t-meta text-muted-foreground">{signature}</span>
    </article>
  );
}

/** The letter to week-two self: sealed until it can open, then opened with the seal breaking. */
export function SelfLetterCard({
  canOpen,
  initialBody,
  primary,
  compact = false,
}: {
  canOpen: boolean;
  initialBody: string | null;
  primary: boolean;
  compact?: boolean;
}) {
  const [body, setBody] = useState(initialBody);
  const [breaking, setBreaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function open() {
    setError(null);
    startTransition(async () => {
      const result = await openSelfLetter();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBreaking(true);
      await new Promise((resolve) => setTimeout(resolve, 900));
      setBody(result.body);
      setBreaking(false);
    });
  }

  if (body !== null) return <LetterPaper body={body} signature="From you, before Ramadan" />;

  return (
    <Card padding="lg" className="flex flex-col items-center gap-6 text-center">
      <Envelope breaking={breaking} className={compact ? "max-w-[240px]" : ""} />
      <div className="flex flex-col gap-1">
        <h2 className="t-title">{canOpen ? "You wrote this for now." : "Sealed until week two."}</h2>
        <p className="t-ui text-muted-foreground">
          {canOpen
            ? "The letter you wrote before Ramadan, for the days it gets hard."
            : "It opens on Day 8, or sooner if the days get hard."}
        </p>
      </div>
      {canOpen && (
        <Button variant={primary ? "primary" : "secondary"} disabled={pending} onClick={open}>
          {pending ? "Breaking the seal…" : "Open your letter"}
        </Button>
      )}
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}

/** The one letter from a stranger. */
export function StrangerLetterCard({
  initial,
  delivered,
  canReceive,
}: {
  initial: StrangerLetter | null;
  delivered: boolean;
  canReceive: boolean;
}) {
  const [letter, setLetter] = useState(initial);
  const [empty, setEmpty] = useState(delivered && !initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function receive() {
    setError(null);
    startTransition(async () => {
      const result = await receiveStrangerLetter();
      if (!result.ok) setError(result.error);
      else if (result.letter) setLetter(result.letter);
      else setEmpty(true);
    });
  }

  if (letter) return <LetterPaper body={letter.letter_body} signature="From someone you'll never meet" />;

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="t-title">A letter from a stranger</h2>
        <p className="t-ui text-muted-foreground">
          {canReceive
            ? "Someone wrote this for whoever needed it this week. It arrives once, with no name."
            : "From week two, one letter from someone you'll never meet."}
        </p>
      </div>
      {canReceive &&
        (empty ? (
          <p className="t-ui text-muted-foreground">No letters are waiting yet. Check back tomorrow.</p>
        ) : (
          <Button variant="secondary" disabled={pending} onClick={receive} className="self-start">
            {pending ? "Fetching…" : "Receive it"}
          </Button>
        ))}
      {error && <ErrorText>{error}</ErrorText>}
    </Card>
  );
}

/** Write a letter for a stranger. A person reads it before anyone receives it. */
export function WriteStrangerLetter() {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    setError(null);
    startTransition(async () => {
      const result = await submitStrangerLetter(body);
      if (result.ok) setSent(true);
      else setError(result.error);
    });
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="t-title">Write to a stranger</h2>
        <p className="t-ui text-muted-foreground">
          One person you&apos;ll never meet receives it, once, with no name attached. Every letter is read by a
          person before it&apos;s sent.
        </p>
      </div>
      {sent ? (
        <p className="t-body">Sent. Someone will need it.</p>
      ) : open ? (
        <>
          <Textarea
            personal
            value={body}
            maxLength={2000}
            onChange={(e) => setBody(e.target.value)}
            aria-label="Letter for a stranger"
            className="min-h-48"
          />
          {error && <ErrorText>{error}</ErrorText>}
          <div className="flex gap-3">
            <Button variant="secondary" disabled={pending || !body.trim()} onClick={send}>
              {pending ? "Sending…" : "Send it"}
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Not now
            </Button>
          </div>
        </>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)} className="self-start">
          Write a letter
        </Button>
      )}
    </Card>
  );
}
