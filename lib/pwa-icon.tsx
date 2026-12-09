import { ImageResponse } from "next/og";

const NIGHT = "#03060F";
const PARCH = "#D8D5B0";

/**
 * Qamah's app icon: the geometric ring Q in parchment on a night tile.
 * `safe` shrinks the Q into the centre so Android's maskable crop never cuts it.
 * Same drawing as app/icon.svg and the logo files.
 */
export function qIcon(size: number, safe = false): ImageResponse {
  const scale = safe ? 0.62 : 0.78;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<rect width="100" height="100" fill="${NIGHT}"/>` +
    `<g transform="translate(50 50) scale(${scale}) translate(-50 -50)">` +
    `<g fill="none" stroke="${PARCH}" stroke-width="10">` +
    `<circle cx="48" cy="47" r="31"/><path d="M61 61 L82 84"/>` +
    `</g></g></svg>`;
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} width={size} height={size} alt="" />
    ),
    { width: size, height: size },
  );
}
