import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title =
    searchParams.get("title") ||
    "GlobalChhanakya — Daily SSC Current Affairs & MCQs";
  const subtitle =
    searchParams.get("subtitle") ||
    "CGL • CHSL • MTS • CPO • Stenographer • GD (100% Free)";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #451a03 100%)",
          color: "#f8fafc",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "12px",
              background: "#f59e0b",
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: "24px",
            }}
          >
            GC
          </div>
          <span style={{ fontSize: "28px", fontWeight: 700, color: "#fbbf24" }}>
            GlobalChhanakya
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "48px", fontWeight: 800, lineHeight: 1.15 }}>
            {title.slice(0, 110)}
          </div>
          <div style={{ fontSize: "24px", color: "#cbd5e1" }}>{subtitle}</div>
        </div>

        <div style={{ fontSize: "20px", color: "#94a3b8" }}>
          Automated AI Current Affairs • Ask Chanakya Mentor • Free Monthly PDFs
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
