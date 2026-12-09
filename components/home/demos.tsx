"use client";

import { useState } from "react";
import { Envelope } from "@/components/ui/seal";
import { LetterModal } from "@/components/ui/letter-modal";

const SAMPLE =
  "To whoever reads this,\n\nIf today was heavy, you don't have to make it up tomorrow. Do the small version. It still counts, and so do you.\n\nSomeone who fasted with you";

/** The community panel on the landing page: tap the seal and a stranger's letter comes out of the envelope. Nothing is saved. */
export function SealDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <button type="button" onClick={() => setOpen(true)} aria-label="Open the letter" className="lift block w-full max-w-[340px]">
        <Envelope className="max-w-none" />
      </button>
      <button type="button" onClick={() => setOpen(true)} className="draw-line font-label text-[16px] font-semibold">
        Tap the seal to read it
      </button>
      {open && <LetterModal body={SAMPLE} signature="From someone you'll never meet" onClose={() => setOpen(false)} />}
    </div>
  );
}
