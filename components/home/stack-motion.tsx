"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Scroll motion for the landing page, scoped to its children. Each effect is
 * used once, where it means something:
 *
 * - `[data-progress]`: a thin line at the top that fills as you read.
 * - `[data-parallax]`: the hero's maroon block drifts slower than the page.
 * - `[data-lit]`: the problem paragraph lights up word by word as it scrolls
 *   through (the words are wrapped in `.q-lit-word` spans).
 * - `[data-hscroll]`: the five steps pin and travel sideways (from 768px, at
 *   any motion setting since it follows the visitor's scroll). On phones the
 *   row scrolls natively with snap.
 * - `[data-stack]`: the three closing panels pin and the next slides over;
 *   the covered panel's `[data-stack-inner]` sinks back.
 * - `[data-zoom]`: the closing invitation grows into place.
 * - `[data-wipe]`: headings are uncovered from the left.
 *
 * With reduced motion, only the lit words and the sideways steps remain.
 */
export function StackMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();

    // Opacity only, so it runs whatever the motion setting.
    mm.add("all", () => {
      gsap.utils.toArray<HTMLElement>("[data-lit]", el).forEach((para) => {
        const words = gsap.utils.toArray<HTMLElement>(".q-lit-word", para);
        para.dataset.litReady = "true";
        ScrollTrigger.create({
          trigger: para,
          start: "top 80%",
          end: "bottom 45%",
          scrub: true,
          onUpdate: (self) => {
            const lit = Math.round(self.progress * words.length);
            words.forEach((w, i) => w.toggleAttribute("data-lit", i < lit));
          },
        });
      });

    });

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const bar = el.querySelector<HTMLElement>("[data-progress]");
      if (bar) {
        gsap.to(bar, {
          scaleX: 1,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.3 },
        });
      }

      gsap.utils.toArray<HTMLElement>("[data-parallax]", el).forEach((layer) => {
        gsap.to(layer, {
          yPercent: Number(layer.dataset.parallax ?? 18),
          ease: "none",
          scrollTrigger: { trigger: layer.parentElement ?? layer, start: "top top", end: "bottom top", scrub: true },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-wipe]", el).forEach((heading) => {
        gsap.fromTo(
          heading,
          { clipPath: "inset(0 100% 0 0)", x: -24 },
          {
            clipPath: "inset(0 0% 0 0)",
            x: 0,
            ease: "power2.inOut",
            scrollTrigger: { trigger: heading, start: "top 88%", end: "top 55%", scrub: 0.6 },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-zoom]", el).forEach((panel) => {
        gsap.fromTo(
          panel,
          { scale: 0.86, borderRadius: "72px" },
          {
            scale: 1,
            borderRadius: "40px",
            ease: "none",
            scrollTrigger: { trigger: panel, start: "top bottom", end: "top 35%", scrub: true },
          },
        );
      });
    });

    // The steps travel sideways while the section is pinned. This follows the
    // visitor's own scroll and never plays by itself, so it runs whatever the
    // motion setting; only the extra card pop is left out under reduced motion.
    mm.add(
      { wide: "(min-width: 768px)", calm: "(prefers-reduced-motion: reduce)" },
      (ctx) => {
        const { wide, calm } = ctx.conditions as { wide: boolean; calm: boolean };
        if (!wide) return;
        const cleanups: (() => void)[] = [];
        gsap.utils.toArray<HTMLElement>("[data-hscroll]", el).forEach((section) => {
          const track = section.querySelector<HTMLElement>("[data-hscroll-track]");
          const fill = section.querySelector<HTMLElement>("[data-hscroll-fill]");
          if (!track) return;
          section.dataset.pinned = "true";
          track.style.overflow = "visible";
          const distance = () => Math.max(0, track.scrollWidth - track.clientWidth);
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: section,
              start: "top top",
              end: () => `+=${distance()}`,
              pin: true,
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          });
          tl.to(track, { x: () => -distance(), ease: "none" }, 0);
          if (fill) tl.fromTo(fill, { scaleX: 0.2 }, { scaleX: 1, ease: "none" }, 0);
          if (!calm) {
            // Each card's icon turns in as its card slides into view.
            gsap.utils.toArray<HTMLElement>("[data-step-icon]", track).forEach((icon) => {
              gsap.fromTo(
                icon,
                { rotate: -90, scale: 0.6 },
                {
                  rotate: 0,
                  scale: 1,
                  ease: "back.out(1.6)",
                  scrollTrigger: {
                    trigger: icon,
                    containerAnimation: tl,
                    start: "left 95%",
                    end: "left 60%",
                    scrub: true,
                  },
                },
              );
            });
          }
          cleanups.push(() => {
            delete section.dataset.pinned;
            track.style.overflow = "";
          });
        });
        return () => cleanups.forEach((c) => c());
      },
    );

    // Wide screens only: the closing panels stack.
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 1024px)", () => {
      const panels = gsap.utils.toArray<HTMLElement>("[data-stack]", el);
      panels.forEach((panel, i) => {
        const next = panels[i + 1];
        if (!next) return;
        ScrollTrigger.create({
          trigger: panel,
          start: () => (panel.offsetHeight <= window.innerHeight ? "top top" : "bottom bottom"),
          endTrigger: next,
          end: "top top",
          pin: true,
          pinSpacing: false,
          invalidateOnRefresh: true,
        });
        const inner = panel.querySelector<HTMLElement>("[data-stack-inner]");
        if (inner) {
          gsap.to(inner, {
            scale: 0.93,
            y: -32,
            transformOrigin: "50% 0%",
            ease: "none",
            scrollTrigger: { trigger: next, start: "top bottom", end: "top top", scrub: true },
          });
        }
      });
    });

    return () => {
      mm.revert();
      el.querySelectorAll<HTMLElement>("[data-lit-ready]").forEach((p) => delete p.dataset.litReady);
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
