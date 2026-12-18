import { ImageResponse } from "next/og";

export const alt = "Examen civique 2026 : entraînement gratuit aux questions officielles";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#f6f7fb", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", height: 16, width: 360, marginBottom: 48 }}>
          <div style={{ flex: 1, background: "#1d3f8f" }} />
          <div style={{ flex: 1, background: "#ffffff" }} />
          <div style={{ flex: 1, background: "#c1272d" }} />
        </div>
        <div style={{ fontSize: 76, fontWeight: 800, color: "#1d3f8f", lineHeight: 1.1 }}>Examen civique 2026</div>
        <div style={{ fontSize: 44, color: "#121826", marginTop: 24 }}>Questions officielles, réponses expliquées</div>
        <div style={{ fontSize: 44, color: "#121826" }}>et examens blancs — gratuit</div>
        <div style={{ fontSize: 28, color: "#5b6475", marginTop: 40 }}>Carte de résident · Carte pluriannuelle · Naturalisation</div>
      </div>
    ),
    size,
  );
}
