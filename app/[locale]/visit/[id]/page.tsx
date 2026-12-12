import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCurrentSession } from "@/entities/session";
import { getAgentVisitDetail } from "@/entities/visit";
import { VisitDetailPage } from "@/pages/visit-detail";

export const dynamic = "force-dynamic";

export default async function AgentVisitDetailRoute({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const session = await getCurrentSession();
  if (!session) {
    const nextPath = `/${locale}/visit/${encodeURIComponent(id)}`;
    redirect(`/${locale}?next=${encodeURIComponent(nextPath)}`);
  }

  const detail = await getAgentVisitDetail(session.user.id, session.user.role, id);
  if (!detail) {
    notFound();
  }

  return (
    <VisitDetailPage detail={detail} locale={locale} isAdmin={session.user.role === "admin"} />
  );
}
