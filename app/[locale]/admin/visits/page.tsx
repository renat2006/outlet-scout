import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCurrentSession } from "@/entities/session";
import {
  adminVisitFiltersSchema,
  getAdminVisitDetail,
  listAdminFilterOptions,
  listAdminVisits,
} from "@/entities/visit";
import { AdminVisitsPage } from "@/pages/admin-visits";

export const dynamic = "force-dynamic";

export default async function AdminVisitsRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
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

  const rawSearch = await searchParams;
  const filters = adminVisitFiltersSchema.parse(rawSearch);

  const [visits, filterOptions, selectedVisit] = await Promise.all([
    listAdminVisits(filters),
    listAdminFilterOptions(),
    filters.visit ? getAdminVisitDetail(filters.visit) : Promise.resolve(null),
  ]);

  return (
    <AdminVisitsPage
      user={session.user}
      locale={locale}
      filters={filters}
      filterOptions={filterOptions}
      visits={visits}
      selectedVisit={selectedVisit}
    />
  );
}
