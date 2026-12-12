import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import {
  listCitiesWithOutletCounts,
  listCountriesWithCityCounts,
  listCountryProviders,
} from "@/entities/geo";
import { getCurrentSession } from "@/entities/session";
import { AdminGeoPage } from "@/pages/admin-geo";

export const dynamic = "force-dynamic";

export default async function AdminGeoRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ country?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getCurrentSession();
  if (!session) {
    redirect(`/${locale}`);
  }
  if (session.user.role !== "admin") {
    redirect(`/${locale}/app`);
  }

  const { country: requestedIso } = await searchParams;
  const countries = await listCountriesWithCityCounts();
  const normalizedIso = requestedIso?.trim().toUpperCase();

  const selectedCountry =
    (normalizedIso ? countries.find((item) => item.isoCode === normalizedIso) : undefined) ??
    countries.find((item) => item.isActive && !item.archivedAt) ??
    countries[0] ??
    null;

  const [cities, providers] = selectedCountry
    ? await Promise.all([
        listCitiesWithOutletCounts(selectedCountry.id),
        listCountryProviders(selectedCountry.id),
      ])
    : [[], []];

  return (
    <AdminGeoPage
      user={session.user}
      locale={locale}
      countries={countries}
      selectedCountry={selectedCountry}
      cities={cities}
      providers={providers}
    />
  );
}
