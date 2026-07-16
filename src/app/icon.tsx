import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default async function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0a0a0a",
        borderRadius: 6,
      }}
    >
      <svg width="26" height="26" viewBox="0 0 30 30">
        <circle
          cx="5"
          cy="25"
          r="2.5"
          stroke="#D8A82D"
          strokeWidth="1.5"
          fill="none"
        />
        <line x1="5" y1="25" x2="14" y2="12" stroke="#D8A82D" strokeWidth="2" />
        <circle
          cx="14"
          cy="12"
          r="2.2"
          stroke="#378ADD"
          strokeWidth="1.5"
          fill="none"
        />
        <line x1="14" y1="12" x2="25" y2="6" stroke="#378ADD" strokeWidth="2" />
        <circle
          cx="25"
          cy="6"
          r="2"
          stroke="#D854A8"
          strokeWidth="1.5"
          fill="none"
        />
      </svg>
    </div>,
    { ...size },
  );
}
