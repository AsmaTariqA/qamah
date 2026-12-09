import { ImageResponse } from "next/og";

export const alt = "Write to a stranger this Ramadan. One anonymous letter for someone's hardest week.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#D8D5B0";
const INK = "#03060F";
const SEAL = "#390000";

/** The share card for /write: paper, ink, and the one wax seal. */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: PAPER,
          color: INK,
          padding: "72px 88px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 640 }}>
          <div style={{ fontSize: 24, letterSpacing: 4, textTransform: "uppercase", opacity: 0.68 }}>
            Qamah · Write to a stranger
          </div>
          <div style={{ fontSize: 68, lineHeight: 1.08, marginTop: 28, letterSpacing: -1.5 }}>
            Write to someone you&apos;ll never meet.
          </div>
          <div style={{ fontSize: 30, lineHeight: 1.35, marginTop: 28, opacity: 0.68 }}>
            One anonymous letter for someone&apos;s hardest week of Ramadan. No names, no account.
          </div>
        </div>
        <div
          style={{
            width: 300,
            height: 210,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            background: "#FFFAF0",
            border: `2px solid ${INK}29`,
            borderRadius: 10,
            boxShadow: "0 18px 40px rgba(0,48,73,0.16)",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: 300,
              height: 105,
              display: "flex",
              borderBottom: `2px solid ${INK}29`,
            }}
          />
          <div style={{ width: 84, height: 84, borderRadius: 999, background: SEAL, display: "flex" }} />
        </div>
      </div>
    ),
    size,
  );
}
