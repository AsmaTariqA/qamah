import { ImageResponse } from "next/og";

const PAPER = "#FDF0D5";
const SEAL = "#841400";

/**
 * Qamah's app icon: the wax seal on paper. `safe` shrinks the seal into the
 * centre 80% so Android's maskable crop never cuts it.
 */
export function sealIcon(size: number, safe = false): ImageResponse {
  const seal = Math.round(size * (safe ? 0.5 : 0.64));
  const ring = Math.round(seal * 0.7);
  const stroke = Math.max(2, Math.round(size * 0.012));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: PAPER,
        }}
      >
        <div
          style={{
            width: seal,
            height: seal,
            borderRadius: 9999,
            background: SEAL,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: ring,
              height: ring,
              borderRadius: 9999,
              border: `${stroke}px solid rgba(253, 240, 213, 0.45)`,
              display: "flex",
            }}
          />
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
