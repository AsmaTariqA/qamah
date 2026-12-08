"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Navigation is words only. The current page sits on a solid ink pill. */
export const NAV = [
  { href: "/today", label: "Today", tab: true },
  { href: "/plan", label: "Plan", tab: true },
  { href: "/letters", label: "Letters", tab: true },
  { href: "/reflect", label: "Reflect", tab: true },
  { href: "/shawwal", label: "Shawwal", tab: false },
  { href: "/account", label: "Account", tab: true },
] as const;

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

const pill = "rounded-full font-label font-medium transition-colors duration-150";
const on = "bg-ink text-paper";
const off = "text-muted-foreground hover:bg-wash-strong hover:text-ink";

/** Sidebar navigation for desktop: 40px rows, numbered like the sections they lead to. */
export function SidebarNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ href, label }, i) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`${pill} flex h-10 items-center justify-between px-4 text-[14px] ${active ? on : off}`}
          >
            {label}
            <span className={`text-[11px] tabular-nums ${active ? "text-paper/55" : "text-faint"}`}>
              {String(i + 1).padStart(2, "0")}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Inline navigation for tablets, in the top bar. */
export function TopNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 rounded-full bg-wash-strong p-1 md:flex lg:hidden">
      {NAV.map(({ href, label }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`${pill} flex h-8 items-center px-3.5 text-[13px] ${active ? on : "text-muted-foreground hover:text-ink"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar for phones: a floating pill of words. */
export function TabBar() {
  const isActive = useActive();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 rounded-full bg-ink p-1.5 shadow-[0_10px_30px_rgb(0_48_73/0.25)] md:hidden"
    >
      <div className="grid grid-cols-5 gap-1">
        {NAV.filter((n) => n.tab).map(({ href, label }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`${pill} flex h-11 items-center justify-center text-[12px] ${
                active ? "bg-paper text-ink" : "text-paper/70 hover:text-paper"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
