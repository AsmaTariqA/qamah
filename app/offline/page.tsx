import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/layout";
import { PublicShell } from "@/components/app/shell";

export const metadata: Metadata = { title: "Offline" };

/** Shown by the service worker when a page can't load without a connection. */
export default function OfflinePage() {
  return (
    <PublicShell arc={null}>
      <div className="py-12 md:py-20">
        <PageHeader
          meta="No connection"
          title="You're offline."
          description={
            <p>
              Qamah keeps your days on the server, not on this phone, so it needs a connection to show them. Your plan
              is safe. Try again when you&apos;re back online.
            </p>
          }
        />
      </div>
    </PublicShell>
  );
}
