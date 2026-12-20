import { NextResponse } from "next/server";
import { z } from "zod";
import { listAgentCities, listCatalogForCountry, listMallsForCity } from "@/entities/geo";
import { listOutletsForCity } from "@/entities/outlet";
import { getCurrentSession } from "@/entities/session";

export const dynamic = "force-dynamic";

const HEADERS = { "Cache-Control": "no-store" };
const uuidSchema = z.string().uuid();

export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: HEADERS });
  }

  const cities = await listAgentCities();
  const requestedCityId = new URL(request.url).searchParams.get("city");
  const selectedCity =
    (requestedCityId && uuidSchema.safeParse(requestedCityId).success
      ? cities.find((city) => city.id === requestedCityId)
      : undefined) ?? cities[0];

  if (!selectedCity) {
    return NextResponse.json(
      {
        cities: [],
        cityId: null,
        malls: [],
        outlets: [],
        catalog: { brands: [], providers: [] },
      },
      { status: 200, headers: HEADERS },
    );
  }

  const [malls, outlets, catalog] = await Promise.all([
    listMallsForCity(selectedCity.id),
    listOutletsForCity(selectedCity.id),
    listCatalogForCountry(selectedCity.countryId),
  ]);

  return NextResponse.json(
    {
      cities,
      cityId: selectedCity.id,
      malls,
      outlets,
      catalog,
    },
    { status: 200, headers: HEADERS },
  );
}
