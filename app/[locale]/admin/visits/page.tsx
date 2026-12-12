import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { listOutletsForAdminMap } from "@/entities/outlet";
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

  const rawSearch = await searchParams;
  const session = await getCurrentSession();
  if (!session) {
    const query = new URLSearchParams();
    for (const [key, val] of Object.entries(rawSearch)) {
      const first = Array.isArray(val) ? val[0] : val;
      if (first) query.set(key, first);
    }
    const qs = query.toString();
    if (qs) {
      const target = `/${locale}/admin/visits?${qs}`;
      redirect(`/${locale}?next=${encodeURIComponent(target)}`);
    }
    redirect(`/${locale}`);
  }
  if (session.user.role !== "admin") {
    redirect(`/${locale}/app`);
  }

  const filters = adminVisitFiltersSchema.parse(rawSearch);

  const [visits, filterOptions, targetOutlets, selectedVisit] = await Promise.all([
    listAdminVisits(filters),
    listAdminFilterOptions(),
    listOutletsForAdminMap(filters.city),
    filters.visit ? getAdminVisitDetail(filters.visit) : Promise.resolve(null),
  ]);

  return (
    <AdminVisitsPage
      user={session.user}
      locale={locale}
      filters={filters}
      filterOptions={filterOptions}
      visits={visits}
      targetOutlets={targetOutlets}
      selectedVisit={selectedVisit}
    />
  );
}
