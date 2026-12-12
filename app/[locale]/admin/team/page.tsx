import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCurrentSession } from "@/entities/session";
import { getTeamStats, listTeamUsers, teamUserFiltersSchema } from "@/entities/user";
import { AdminTeamPage } from "@/pages/admin-team";

export const dynamic = "force-dynamic";

export default async function AdminTeamRoute({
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
  const filters = teamUserFiltersSchema.parse(rawSearch);
  const [members, stats] = await Promise.all([listTeamUsers(filters), getTeamStats()]);

  return (
    <AdminTeamPage
      user={session.user}
      locale={locale}
      filters={filters}
      members={members}
      stats={stats}
    />
  );
}
