import { ImageResponse } from "next/og";
import { site } from "@/site.config";

export const alt = `${site.name}, ${site.role.toLowerCase()}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: 72, background: "#dff0f9", color: "#17212b", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ display: "flex", flexDirection: "column", width: 640 }}>
        <div style={{ fontSize: 80, lineHeight: 1.05, letterSpacing: -2 }}>{site.name}</div>
        <div style={{ fontSize: 34, marginTop: 28, color: "#44596a" }}>{site.role}</div>
      </div>
      <svg width="400" height="400" viewBox="0 0 200 200" style={{ transform: "rotate(12deg)" }}>
        <path d="M100 36 6 128 58 122Z" fill="#E4412B" /><path d="M100 36 194 128 142 122Z" fill="#c93a27" />
        <path d="M100 36 58 122 100 142Z" fill="#FFC629" /><path d="M100 36 142 122 100 142Z" fill="#e6b227" />
        <path d="M100 84 80 133 100 142 120 133Z" fill="#1C2B5A" /><path d="M100 142 91 168 100 162 109 168Z" fill="#E4412B" />
      </svg>
    </div>,
    size,
  );
}
