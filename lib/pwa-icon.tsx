import { ImageResponse } from "next/og";

const CREAM = "#FDF0D5";
const NAVY = "#003049";
const MAROON = "#841400";

/**
 * Qamah's app icon: the geometric ring Q in navy with a maroon tail, on a cream tile.
 * `safe` shrinks the Q into the centre so Android's maskable crop never cuts it.
 * `scale` overrides how much of the tile the Q fills (1 = the full 100-unit drawing).
 * Same drawing as app/icon.svg and the logo files.
 */
export function qIcon(size: number, safe = false, scale?: number): ImageResponse {
  const s = scale ?? (safe ? 0.62 : 0.78);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<rect width="100" height="100" fill="${CREAM}"/>` +
    `<g transform="translate(50 50) scale(${s}) translate(-50 -50)" fill="none" stroke-width="10">` +
    `<circle cx="48" cy="47" r="31" stroke="${NAVY}"/>` +
    `<path d="M61 61 L82 84" stroke="${MAROON}"/>` +
    `</g></svg>`;
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} width={size} height={size} alt="" />
    ),
    { width: size, height: size },
  );
}
