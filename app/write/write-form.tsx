"use client";

import { useState, useTransition } from "react";
import { LETTER_MAX, letterProblem } from "@/lib/letter-safety";
import { Button } from "@/components/ui/button";
import { Card, ErrorText } from "@/components/ui/layout";
import { Textarea } from "@/components/ui/form";
import { submitPublicLetter } from "./actions";

const SHARE_TEXT =
  "This Ramadan, write a short anonymous letter for a stranger's hardest week. Someone will open it in week two.";

/** The letter itself, then a way to ask someone else to write one. */
export function WriteForm() {
  const [body, setBody] = useState("");
  const [website, setWebsite] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    const problem = letterProblem(body);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await submitPublicLetter(body, website);
      if (result.ok) setSent(true);
      else setError(result.error);
    });
  }

  if (sent) return <Sent onAnother={() => { setBody(""); setSent(false); }} />;

  return (
    <div className="flex flex-col gap-4">
      <Textarea
        personal
        value={body}
        maxLength={LETTER_MAX}
        onChange={(e) => setBody(e.target.value)}
        aria-label="Your letter to a stranger"
        placeholder="Dear stranger,"
        className="min-h-72"
      />
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="primary" disabled={pending || !body.trim()} onClick={send}>
          {pending ? "Sending…" : "Send it to a stranger"}
        </Button>
        <span className="t-ui text-muted-foreground">
          {body.trim().length.toLocaleString("en")} / {LETTER_MAX.toLocaleString("en")}
        </span>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}

/** After sending: ask one more person to write. */
function Sent({ onAnother }: { onAnother: () => void }) {
  const [copied, setCopied] = useState(false);

  function url() {
    return `${window.location.origin}/write`;
  }

  async function share() {
    const link = url();
    if (navigator.share) {
      try {
        await navigator.share({ title: "Write to a stranger", text: SHARE_TEXT, url: link });
        return;
      } catch {
        // Closed the sheet: fall back to copying.
      }
    }
    await copy();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${SHARE_TEXT} ${url()}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function whatsapp() {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${url()}`)}`, "_blank", "noopener");
  }

  return (
    <Card padding="lg" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="t-title">Sent. Someone will need it.</h2>
        <p className="t-body text-muted-foreground">
          A person reads it first. Then, in the second week of Ramadan, it reaches one reader, once, with no name on it.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <span className="t-ui font-medium">Ask one more person to write one</span>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={whatsapp}>
            Share on WhatsApp
          </Button>
          <Button variant="secondary" onClick={share}>
            Share
          </Button>
          <Button variant="ghost" onClick={copy}>
            {copied ? "Copied" : "Copy the link"}
          </Button>
        </div>
        <span className="t-ui text-muted-foreground">
          For Instagram, use Share on your phone, or post the link in your story.
        </span>
      </div>
      <Button variant="ghost" onClick={onAnother} className="self-start">
        + Write another
      </Button>
    </Card>
  );
}
