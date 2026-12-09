"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Envelope } from "@/components/ui/seal";

type Phase = "sealed" | "opening" | "reading" | "returning" | "closing" | "gone";

/**
 * Reads a letter the way a letter is read: the envelope opens, the letter
 * rises out of it and unfolds; closing slides it back inside and the flap
 * shuts. A modal dialog: Escape or "Put it back" closes it, and focus moves
 * to the close button while it's open.
 */
export function LetterModal({
  body,
  signature,
  onClose,
}: {
  body: string;
  signature: string;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("sealed");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const a = setTimeout(() => setPhase("opening"), 80);
    const b = setTimeout(() => setPhase("reading"), 1050);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);

  useEffect(() => {
    if (phase === "reading") closeRef.current?.focus();
    if (phase === "returning") {
      const t = setTimeout(() => setPhase("closing"), 650);
      return () => clearTimeout(t);
    }
    if (phase === "closing") {
      const t = setTimeout(() => setPhase("gone"), 750);
      return () => clearTimeout(t);
    }
    if (phase === "gone") {
      const t = setTimeout(onClose, 250);
      return () => clearTimeout(t);
    }
  }, [phase, onClose]);

  const close = useCallback(() => {
    setPhase((p) => (p === "reading" ? "returning" : p));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [close]);

  const open = phase === "opening" || phase === "reading" || phase === "returning";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="A letter"
      data-phase={phase}
      className="q-letter-overlay fixed inset-0 z-[80] flex items-center justify-center bg-night/90 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="flex w-full max-w-[600px] flex-col items-center">
        <article className="q-letter-paper on-surface relative z-10 flex max-h-[62dvh] w-full flex-col gap-5 overflow-y-auto rounded-[24px] bg-[#F4F1DC] px-7 py-8 text-night md:px-10 md:py-10">
          <p className="t-letter whitespace-pre-wrap">{body}</p>
          <span className="t-meta text-muted-foreground">{signature}</span>
        </article>
        <div className="-mt-6 w-[260px] md:w-[300px]">
          <Envelope breaking={open} className="max-w-none" />
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          disabled={phase !== "reading"}
          className="draw-line mt-6 font-label text-[16px] font-semibold text-parchment disabled:opacity-40"
        >
          Put it back in the envelope
        </button>
      </div>
    </div>,
    document.body,
  );
}
