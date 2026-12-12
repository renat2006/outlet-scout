import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCurrentSession } from "@/entities/session";
import { buildTelegramLoginUrl, sanitizeNextPath } from "@/features/auth-telegram";
import { SignInPage } from "@/pages/sign-in";
import { getServerEnv } from "@/shared/config";

export const dynamic = "force-dynamic";

export default async function SignInRoute({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { next: rawNext } = await searchParams;
  const safeNext = sanitizeNextPath(rawNext);

  const session = await getCurrentSession();
  if (session) {
    redirect(safeNext ? safeNext.fullPath : `/${locale}/app`);
  }

  const env = getServerEnv();
  const loginUrl = env.TELEGRAM_BOT_TOKEN
    ? buildTelegramLoginUrl({
        botToken: env.TELEGRAM_BOT_TOKEN,
        appUrl: env.NEXT_PUBLIC_APP_URL,
        locale,
        nextPath: safeNext?.fullPath ?? null,
      })
    : null;

  return <SignInPage loginUrl={loginUrl} />;
}
