import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: rawSize } = await params;
  const dimension = rawSize === "512" ? 512 : rawSize === "192" ? 192 : null;
  if (!dimension) {
    return new NextResponse(null, { status: 404 });
  }

  const radius = Math.round(dimension * 0.24);
  const glyph = Math.round(dimension * 0.44);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#2453FF",
        borderRadius: `${radius}px`,
        color: "#FFFFFF",
        fontSize: `${glyph}px`,
        fontWeight: 700,
        letterSpacing: "-0.04em",
      }}
    >
      OS
    </div>,
    {
      width: dimension,
      height: dimension,
    },
  );
}
