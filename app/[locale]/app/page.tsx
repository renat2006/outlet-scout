import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCurrentSession } from "@/entities/session";
import { HomePage } from "@/pages/home";

export const dynamic = "force-dynamic";

export default async function AppHomeRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getCurrentSession();
  if (!session) {
    redirect(`/${locale}`);
  }

  return <HomePage user={session.user} locale={locale} />;
}
