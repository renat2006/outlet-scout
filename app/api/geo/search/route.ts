import { NextResponse } from "next/server";
import { z } from "zod";
import { searchExternalCities, searchPlacesForCity } from "@/entities/geo";
import { getCurrentSession } from "@/entities/session";
import { resolveGoogleMapsUrl } from "@/features/resolve-maps-link";
import { parseMapsShareInput } from "@/shared/lib";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };
const uuidSchema = z.string().uuid();

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: HEADERS });
  }

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") ?? "any";
  const q = (searchParams.get("q") ?? "").trim().slice(0, 400);

  if (kind === "city") {
    if (session.user.role !== "admin") {
      return NextResponse.json({ error: "forbidden" }, { status: 403, headers: HEADERS });
    }
    const countryIso = searchParams.get("countryIso") ?? undefined;
    const cities = await searchExternalCities({ query: q, countryIso });
    return NextResponse.json({ cities }, { status: 200, headers: HEADERS });
  }

  const cityId = searchParams.get("cityId") ?? "";
  if (!uuidSchema.safeParse(cityId).success) {
    return NextResponse.json({ places: [] }, { status: 200, headers: HEADERS });
  }

  // If someone pasted a link into the search input, resolve it silently into a candidate.
  const share = parseMapsShareInput(q);
  if (share.url) {
    const resolved = await resolveGoogleMapsUrl(q);
    if (resolved.ok) {
      return NextResponse.json(
        {
          places: [
            {
              source: "osm",
              kind: kind === "mall" ? "mall" : "store",
              name:
                resolved.placeName ??
                share.placeName ??
                `${resolved.lat.toFixed(5)}, ${resolved.lng.toFixed(5)}`,
              address: resolved.address ?? share.address,
              lat: resolved.lat,
              lng: resolved.lng,
            },
          ],
        },
        { status: 200, headers: HEADERS },
      );
    }
  }

  const placeKind = kind === "mall" || kind === "store" ? kind : "any";
  const places = await searchPlacesForCity({
    cityId,
    query: q,
    kind: placeKind,
  });

  return NextResponse.json({ places }, { status: 200, headers: HEADERS });
}
