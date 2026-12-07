"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconAccount, IconLetter, IconMoon, IconPlan, IconReflect, IconToday } from "@/components/ui/icons";

export const NAV = [
  { href: "/today", label: "Today", Icon: IconToday, tab: true },
  { href: "/plan", label: "Plan", Icon: IconPlan, tab: true },
  { href: "/letters", label: "Letters", Icon: IconLetter, tab: true },
  { href: "/reflect", label: "Reflect", Icon: IconReflect, tab: true },
  { href: "/shawwal", label: "Shawwal", Icon: IconMoon, tab: false },
  { href: "/account", label: "Account", Icon: IconAccount, tab: true },
] as const;

function useActive() {
  const pathname = usePathname();
  return (href: string) => pathname === href || pathname.startsWith(`${href}/`);
}

/** Sidebar navigation for desktop. Rows are 36px with 2px between them. */
export function SidebarNav() {
  const isActive = useActive();
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {NAV.map(({ href, label, Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-9 items-center gap-2.5 rounded-[var(--radius-control)] px-3 text-[14px] transition-colors duration-150 ${
              active ? "bg-wash-strong text-ink" : "text-muted hover:bg-wash hover:text-ink"
            }`}
          >
            <Icon />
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
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex lg:hidden">
      {NAV.map(({ href, label }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-9 items-center rounded-[var(--radius-control)] px-3 text-[14px] transition-colors duration-150 ${
              active ? "bg-wash-strong text-ink" : "text-muted hover:bg-wash hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Bottom tab bar for phones. */
export function TabBar() {
  const isActive = useActive();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
    >
      <div className="grid grid-cols-5">
        {NAV.filter((n) => n.tab).map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-150 ${
                active ? "text-ink" : "text-muted"
              }`}
            >
              <Icon />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
