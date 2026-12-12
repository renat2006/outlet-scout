import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSession } from "@/entities/session";
import { resolveGoogleMapsUrl } from "@/features/resolve-maps-link";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

const bodySchema = z.object({
  url: z.string().trim().min(1).max(2000),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: HEADERS });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400, headers: HEADERS });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400, headers: HEADERS });
  }

  const result = await resolveGoogleMapsUrl(parsed.data.url);
  return NextResponse.json(result, { status: 200, headers: HEADERS });
}
