"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Navigation is words only. The current page sits on a solid cream block. */
export const NAV = [
  { href: "/today", label: "Today", tab: true },
  { href: "/plan", label: "Plan", tab: true },
  { href: "/agent", label: "Adjust", tab: true },
  { href: "/letters", label: "Letters", tab: true },
  { href: "/reflect", label: "Reflect", tab: true },
  { href: "/shawwal", label: "Shawwal", tab: false },
  { href: "/account", label: "Account", tab: true },
] as const;

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

const pill = "rounded-xl font-label font-medium";
const on = "bg-maroon text-parchment";
/** Unchosen items: a maroon block sweeps up under the words on hover. */
const off = "sweep text-ink [--sweep:var(--color-maroon)] [--sweep-fg:var(--color-parchment)]";

/** Sidebar navigation for desktop: 44px rows of words on the parchment sidebar. */
export function SidebarNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ href, label }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`${pill} flex h-11 items-center justify-between px-4 text-[16px] ${active ? on : off}`}
          >
            {label}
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
    <nav aria-label="Main" className="hidden items-center gap-1 rounded-xl bg-wash-strong p-1 md:flex lg:hidden rounded-2xl">
      {NAV.map(({ href, label }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`${pill} flex h-8 items-center px-3.5 text-[13px] ${active ? on : off}`}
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
      className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 on-surface rounded-2xl bg-parchment p-1.5 md:hidden"
    >
      <div className="grid grid-cols-6 gap-1">
        {NAV.filter((n) => n.tab).map(({ href, label }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`${pill} flex h-11 items-center justify-center text-[11px] sm:text-[12px] ${
                active ? "bg-night text-parchment" : off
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
