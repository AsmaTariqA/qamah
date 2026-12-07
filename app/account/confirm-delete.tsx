"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ConfirmDelete({ action }: { action: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button variant="secondary" className="self-start" onClick={() => setAsking(true)}>
        Delete everything I&apos;ve written
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <Button type="submit" variant="primary">
        Yes, delete it all
      </Button>
      <Button variant="ghost" onClick={() => setAsking(false)}>
        Keep it
      </Button>
    </form>
  );
}
