import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The real moon for a night of the month: NASA SVS "Moon Phase and Libration,
 * 2027" frames (svs.gsfc.nasa.gov/5691), one per night at 18:00 UTC, so each
 * day shows the phase the sky actually had. Ramadan 1448 nights are
 * `public/moon/ramadan-01.jpg` … `ramadan-30.jpg`; the six fasts of Shawwal use
 * `shawwal-2.jpg` … `shawwal-7.jpg`.
 *
 * `glow` sets how bright the moon is: `lit` for a kept day, `half` for a day
 * that needs adjusting, `dim` for a day not marked (or not here yet).
 * Pass `pop` where a tap just lit it, to play the squash. The frame's black
 * sky is masked away so it sits on any surface.
 */
export type MoonGlow = "lit" | "half" | "dim";

const GLOW: Record<MoonGlow, string> = {
  lit: "opacity-100 brightness-[1.7] contrast-[1.15]",
  half: "opacity-80 brightness-[1.25]",
  dim: "opacity-40 grayscale brightness-[0.9]",
};

export function Moon({
  day,
  month = "ramadan",
  size = 40,
  glow = "lit",
  pop = false,
  className,
}: {
  day: number;
  month?: "ramadan" | "shawwal";
  size?: number;
  glow?: MoonGlow;
  pop?: boolean;
  className?: string;
}) {
  const n = month === "ramadan" ? Math.min(30, Math.max(1, day)) : Math.min(7, Math.max(2, day));
  const src = month === "ramadan" ? `/moon/ramadan-${String(n).padStart(2, "0")}.jpg` : `/moon/shawwal-${n}.jpg`;
  return (
    <Image
      key={glow}
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={cn(
        // The faint disc behind the frame shows the whole moon, so even a thin crescent reads as a moon.
        "block flex-none rounded-full bg-[radial-gradient(closest-side,rgb(216_213_176/0.16)_94%,transparent_100%)] transition-[opacity,filter] duration-300 [mask-image:radial-gradient(closest-side,#000_92%,transparent_100%)]",
        GLOW[glow],
        pop && "[animation:squash-pop_460ms_var(--ease-out-soft)]",
        className,
      )}
    />
  );
}
