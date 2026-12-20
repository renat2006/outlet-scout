import { NextResponse } from "next/server";
import { z } from "zod";
import { reverseLookupPlace } from "@/entities/geo";
import { getCurrentSession } from "@/entities/session";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };

const querySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  cityId: z.string().uuid().optional(),
});

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: HEADERS });
  }

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    lat: searchParams.get("lat"),
    lng: searchParams.get("lng"),
    cityId: searchParams.get("cityId") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_coordinates" }, { status: 400, headers: HEADERS });
  }

  const result = await reverseLookupPlace(parsed.data);
  return NextResponse.json(result, { status: 200, headers: HEADERS });
}
