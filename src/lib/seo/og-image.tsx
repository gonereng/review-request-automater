import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** Social preview card in the landing page style: dark background, orange star mark, big title. */
export function ogImage({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#0a0908", color: "white", fontFamily: "sans-serif", position: "relative" }}>
        <div style={{ position: "absolute", top: -260, left: 200, width: 800, height: 520, borderRadius: 9999, background: "rgba(230,98,57,0.28)", filter: "blur(120px)", display: "flex" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: "#e66239", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
            </svg>
          </div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>Review Requests</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 26, color: "#f08a63", textTransform: "uppercase", letterSpacing: 3 }}>{eyebrow}</div>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, maxWidth: 1000 }}>{title}</div>
          <div style={{ fontSize: 30, color: "#a3a3a3", maxWidth: 980 }}>{text}</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
