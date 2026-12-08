import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { DM_Sans, Poppins } from "next/font/google";
import { readDemoDate } from "@/lib/arc";
import { DemoBar } from "@/components/demo-bar";
import { ServiceWorker } from "@/components/service-worker";
import { TimeZoneCookie } from "@/components/time-zone-cookie";
import "./globals.css";

/** DM Sans carries everything you read. The optical-size axis keeps big headings tight. */
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

/** Poppins for what you scan: labels, figures, buttons and navigation. */
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://qamah.vercel.app"),
  title: { default: "Qamah", template: "%s · Qamah" },
  description: "Plan for your weakest self. A private Ramadan companion for before, during and after the month.",
  applicationName: "Qamah",
  appleWebApp: { capable: true, title: "Qamah", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#FDF0D5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-arc="before"
      className={`${dmSans.variable} ${poppins.variable} h-full`}
    >
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <Suspense fallback={null}>
          <DemoBarSlot />
        </Suspense>
        {children}
        <TimeZoneCookie />
        <ServiceWorker />
      </body>
    </html>
  );
}

async function DemoBarSlot() {
  const date = await readDemoDate();
  if (!date) return null;
  return <DemoBar key={date} date={date} />;
}
