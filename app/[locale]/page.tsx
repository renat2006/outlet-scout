import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getCurrentSession } from "@/entities/session";
import { buildTelegramLoginUrl } from "@/features/auth-telegram";
import { SignInPage } from "@/pages/sign-in";
import { getServerEnv } from "@/shared/config";

export const dynamic = "force-dynamic";

export default async function SignInRoute({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getCurrentSession();
  if (session) {
    redirect(`/${locale}/app`);
  }

  const env = getServerEnv();
  const loginUrl = env.TELEGRAM_BOT_TOKEN
    ? buildTelegramLoginUrl({
        botToken: env.TELEGRAM_BOT_TOKEN,
        appUrl: env.NEXT_PUBLIC_APP_URL,
        locale,
      })
    : null;

  return <SignInPage loginUrl={loginUrl} />;
}
