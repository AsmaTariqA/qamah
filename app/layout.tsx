import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, Newsreader, Reem_Kufi } from "next/font/google";
import { readDemoDate } from "@/lib/arc";
import { DemoBar } from "@/components/demo-bar";
import { TimeZoneCookie } from "@/components/time-zone-cookie";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const reemKufi = Reem_Kufi({
  variable: "--font-reem-kufi",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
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
      className={`${newsreader.variable} ${plexSans.variable} ${reemKufi.variable} h-full`}
    >
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <Suspense fallback={null}>
          <DemoBarSlot />
        </Suspense>
        {children}
        <TimeZoneCookie />
      </body>
    </html>
  );
}

async function DemoBarSlot() {
  const date = await readDemoDate();
  if (!date) return null;
  return <DemoBar key={date} date={date} />;
}
