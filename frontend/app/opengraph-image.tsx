import { ImageResponse } from "next/og";

export const alt =
  "EquiLens Enterprise — Analitik Saham BEI, Pro Trading Chart & Explainable Quant Score";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background:
            "linear-gradient(135deg, #070b14 0%, #0f172a 55%, #06281e 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "18px",
                height: "18px",
                borderRadius: "9999px",
                background: "#34d399",
              }}
            />
            <span
              style={{
                fontSize: "34px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
              }}
            >
              EquiLens
            </span>
            <span
              style={{
                fontSize: "16px",
                fontWeight: 600,
                color: "#34d399",
                border: "1px solid rgba(52, 211, 153, 0.35)",
                background: "rgba(16, 185, 129, 0.14)",
                padding: "6px 14px",
                borderRadius: "9999px",
              }}
            >
              ENTERPRISE v3.0
            </span>
          </div>

          <span
            style={{
              fontSize: "18px",
              color: "#94a3b8",
              fontFamily: "monospace",
            }}
          >
            841+ EMITEN BEI • LIVE
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "54px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              maxWidth: "960px",
            }}
          >
            Institutional IDX Analytics &amp; Explainable Quant Terminal
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#cbd5e1",
              lineHeight: 1.45,
              maxWidth: "900px",
            }}
          >
            Komparasi 30 indikator fundamental lintas sektor, Pro Trading Chart
            dengan alat gambar interaktif, SSE live tick, dan berita pasar real-time.
          </div>
        </div>

        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
          {[
            "Pro Trading Indicators & Drawing",
            "Explainable Quant Score (XAI)",
            "Live SSE & Market Pulse",
            "Multi-Source Verified (TV • YF • GF • BEI)",
          ].map((tag) => (
            <div
              key={tag}
              style={{
                fontSize: "18px",
                fontWeight: 600,
                color: "#e2e8f0",
                border: "1px solid rgba(148, 163, 184, 0.25)",
                background: "rgba(15, 23, 42, 0.72)",
                padding: "10px 18px",
                borderRadius: "12px",
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
