import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo/metadata";
import { ImageResponse } from "next/og";

export const alt = "Newsly — Know it first";
export const size = { width: 1200, height: 630 };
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
          padding: 80,
          background: "#14110f",
          color: "#faf6ef",
        }}
      >
        <div style={{ fontSize: 44 }}>{SITE_NAME}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 120, letterSpacing: -4 }}>Know it first.</div>
          <div style={{ marginTop: 24, fontSize: 34, lineHeight: 1.4, color: "#c9c0b3" }}>
            {SITE_DESCRIPTION}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
