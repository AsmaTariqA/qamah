"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Motion that works on phones as well as desktops, mounted once in the root
 * layout. Hover effects never fire on a touch screen, so on every page:
 *
 * - Blocks rise into place as they scroll into view: each top-level block of
 *   `<main>`, and anything marked `[data-reveal]`. Siblings that arrive
 *   together are staggered. With reduced motion they only fade.
 * - In the installed app (display-mode: standalone) and on phones, each new
 *   page slides in from the side, like a native app.
 *
 * Everything here runs through the Web Animations API, so no attribute or
 * inline style is ever added to server-rendered markup: React's hydration
 * sees exactly the HTML the server sent. Without JavaScript, nothing is
 * hidden. (The circle figures tilt themselves on touch screens; see Orbit.)
 */
export function TouchMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const phone = window.matchMedia("(max-width: 767px)").matches;

    const hidden: Keyframe = calm ? { opacity: 0 } : { opacity: 0, transform: "translateY(28px) scale(0.985)" };
    const shown: Keyframe = calm ? { opacity: 1 } : { opacity: 1, transform: "none" };

    // Slide the new page in.
    const main = document.querySelector("main");
    if (main && (standalone || phone)) {
      main.animate(
        calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }],
        { duration: 420, easing: EASE },
      );
    }

    const held = new Map<Element, Animation>();
    const reveal = new IntersectionObserver(
      (entries) => {
        const arriving = entries.filter((e) => e.isIntersecting).map((e) => e.target);
        arriving.forEach((el, i) => {
          reveal.unobserve(el);
          held.get(el)?.cancel();
          held.delete(el);
          el.animate([hidden, shown], {
            duration: calm ? 600 : 700,
            delay: Math.min(i, 5) * 70,
            easing: EASE,
            fill: "backwards",
          });
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    const seen = new WeakSet<Element>();
    const scan = () => {
      document.querySelectorAll<HTMLElement>("main > *, [data-reveal]").forEach((el) => {
        if (seen.has(el) || el.closest("[data-no-reveal]")) return;
        seen.add(el);
        held.set(el, el.animate([hidden, hidden], { duration: 1, fill: "forwards" }));
        reveal.observe(el);
      });
    };

    scan();
    // Streamed sections arrive after the first paint; pick them up too.
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      reveal.disconnect();
      held.forEach((a) => a.cancel());
    };
  }, [pathname]);

  return null;
}
