"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Motion that works on phones as well as desktops, mounted once in the root
 * layout. Hover effects never fire on a touch screen, so on every page:
 *
 * - Blocks rise into place as they scroll into view: each top-level block of
 *   `<main>`, and anything marked `[data-reveal]`. Siblings that arrive
 *   together are staggered. With reduced motion they only fade.
 * - On touch screens, the 3D circle figures (`.q-orbit`) tilt by themselves
 *   while they are on screen, since there is no pointer to hover them.
 * - In the installed app (display-mode: standalone) and on phones, each new
 *   page slides in from the side, like a native app.
 *
 * The page stays fully visible without JavaScript: nothing is hidden until
 * `html[data-motion]` is set here.
 */
export function TouchMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = "on";
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) root.dataset.standalone = "true";
  }, []);

  useEffect(() => {
    // Slide the new page in (the CSS only plays it in the app or on phones).
    const main = document.querySelector("main");
    if (main) {
      main.removeAttribute("data-enter");
      void main.offsetWidth;
      main.setAttribute("data-enter", "");
    }

    const touch = window.matchMedia("(hover: none)").matches;
    const seen = new WeakSet<Element>();

    const reveal = new IntersectionObserver(
      (entries) => {
        const arriving = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
        arriving.forEach((el, i) => {
          el.style.setProperty("--reveal-delay", `${Math.min(i, 5) * 70}ms`);
          el.dataset.in = "";
          reveal.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const tilt = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const el = e.target as HTMLElement;
          if (e.isIntersecting) el.dataset.tilt = "on";
          else delete el.dataset.tilt;
        });
      },
      { threshold: 0.6 },
    );

    const scan = () => {
      document.querySelectorAll<HTMLElement>("main > *, [data-reveal]").forEach((el) => {
        if (seen.has(el) || el.closest("[data-no-reveal]")) return;
        seen.add(el);
        el.dataset.reveal = el.dataset.reveal ?? "";
        reveal.observe(el);
      });
      if (touch) {
        document.querySelectorAll<HTMLElement>(".q-orbit").forEach((el) => {
          if (seen.has(el)) return;
          seen.add(el);
          tilt.observe(el);
        });
      }
    };

    scan();
    // Streamed sections arrive after the first paint; pick them up too.
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      reveal.disconnect();
      tilt.disconnect();
    };
  }, [pathname]);

  return null;
}
