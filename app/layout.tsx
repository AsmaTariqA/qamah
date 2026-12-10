import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import { readDemoDate } from "@/lib/arc";
import { DemoBar } from "@/components/demo-bar";
import { ServiceWorker } from "@/components/service-worker";
import { TimeZoneCookie } from "@/components/time-zone-cookie";
import { TouchMotion } from "@/components/motion/touch-motion";
import "./globals.css";

/** DM Sans is the one font across the whole app: headings, body, numbers and the wordmark. */
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://qamah.vercel.app"),
  title: { default: "Qamah", template: "%s · Qamah" },
  description: "Plan for your weakest self. A private Ramadan companion for before, during and after the month.",
  applicationName: "Qamah",
  appleWebApp: { capable: true, title: "Qamah", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#03060F",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-arc="before"
      className={`${dmSans.variable} h-full`}
    >
      <body className="grain flex min-h-full flex-col bg-paper text-ink">
        <Suspense fallback={null}>
          <DemoBarSlot />
        </Suspense>
        {children}
        <TimeZoneCookie />
        <ServiceWorker />
        <Suspense fallback={null}>
          <TouchMotion />
        </Suspense>
      </body>
    </html>
  );
}

async function DemoBarSlot() {
  const date = await readDemoDate();
  if (!date) return null;
  return <DemoBar key={date} date={date} />;
}
