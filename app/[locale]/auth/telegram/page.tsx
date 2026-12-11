import { setRequestLocale } from "next-intl/server";
import { AuthCallbackPage } from "@/pages/auth-callback";

export const dynamic = "force-dynamic";

export default async function TelegramAuthCallbackRoute({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AuthCallbackPage />;
}
