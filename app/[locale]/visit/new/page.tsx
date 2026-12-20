import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { listAgentCities, listCatalogForCountry, listMallsForCity } from "@/entities/geo";
import { listOutletsForCity } from "@/entities/outlet";
import { getCurrentSession } from "@/entities/session";
import { VisitNewPage } from "@/pages/visit-new";

export const dynamic = "force-dynamic";

export default async function NewVisitRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ city?: string; mall?: string; floor?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getCurrentSession();
  if (!session) {
    redirect(`/${locale}`);
  }

  const {
    city: requestedCityId,
    mall: requestedMallId,
    floor: requestedFloor,
  } = await searchParams;
  const cities = await listAgentCities();
  const selectedCity =
    (requestedCityId ? cities.find((item) => item.id === requestedCityId) : undefined) ??
    cities[0] ??
    null;

  if (!selectedCity) {
    return (
      <VisitNewPage
        locale={locale}
        userId={session.user.id}
        cities={[]}
        initialCityId={null}
        initialMalls={[]}
        initialOutlets={[]}
        initialCatalog={{ brands: [], providers: [] }}
      />
    );
  }

  const [malls, outlets, catalog] = await Promise.all([
    listMallsForCity(selectedCity.id),
    listOutletsForCity(selectedCity.id),
    listCatalogForCountry(selectedCity.countryId),
  ]);

  return (
    <VisitNewPage
      locale={locale}
      userId={session.user.id}
      cities={cities}
      initialCityId={selectedCity.id}
      initialMalls={malls}
      initialMallId={requestedMallId}
      initialFloor={requestedFloor}
      initialOutlets={outlets}
      initialCatalog={catalog}
    />
  );
}
