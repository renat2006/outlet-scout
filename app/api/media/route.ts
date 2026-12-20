import { NextResponse } from "next/server";
import { type PhotoSlot, uploadUserMedia } from "@/entities/media";
import { getCurrentSession } from "@/entities/session";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };
const MAX_REQUEST_BYTES = 26 * 1024 * 1024;
const VALID_SLOTS = new Set<PhotoSlot>(["signage", "counter", "extra"]);

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: HEADERS });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "file_too_large" }, { status: 413, headers: HEADERS });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "invalid_form_data" }, { status: 400, headers: HEADERS });
  }

  const file = formData.get("file");
  const kind = formData.get("kind");
  if (!(file instanceof File) || (kind !== "photo" && kind !== "audio")) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400, headers: HEADERS });
  }

  const rawSlot = formData.get("slot");
  const photoSlot =
    typeof rawSlot === "string" && VALID_SLOTS.has(rawSlot as PhotoSlot)
      ? (rawSlot as PhotoSlot)
      : null;

  const rawDuration = formData.get("durationSec");
  let durationSec: number | null = null;
  if (typeof rawDuration === "string" && rawDuration.trim() !== "") {
    const parsed = Number(rawDuration);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 3600) {
      durationSec = parsed;
    }
  }

  const rawConsent = formData.get("consent");
  const consentLogged = rawConsent === null ? true : rawConsent === "on" || rawConsent === "true";

  const result = await uploadUserMedia({
    userId: session.user.id,
    file,
    kind,
    photoSlot,
    durationSec,
    consentLogged,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status, headers: HEADERS });
  }

  return NextResponse.json(
    { id: result.id, kind: result.kind, photoSlot: result.photoSlot },
    { status: 201, headers: HEADERS },
  );
}
