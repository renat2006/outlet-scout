import { useTranslations } from "next-intl";
import { TelegramSignInButton } from "@/features/auth-telegram";
import { LocaleSwitcher } from "@/features/locale-switch";
import { Store } from "@/shared/ui";

interface SignInPageProps {
  loginUrl: string | null;
}

export function SignInPage({ loginUrl }: SignInPageProps) {
  const t = useTranslations("signIn");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col items-center justify-between px-5 pt-16 pb-9">
      <div className="h-12 shrink-0" aria-hidden="true" />

      <section className="flex w-full flex-col items-center gap-4 text-center">
        <div
          className="flex size-14 items-center justify-center rounded-[var(--radius-mobile-card)] bg-accent text-white"
          aria-hidden="true"
        >
          <Store className="size-7" strokeWidth={1.75} />
        </div>
        <div className="flex w-full flex-col items-center gap-2">
          <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.02em] text-ink">
            {t("title")}
          </h1>
          <p className="text-[15px] leading-5 text-ink-secondary">{t("subtitle")}</p>
        </div>
      </section>

      <section className="flex w-full flex-col gap-3">
        <LocaleSwitcher label={t("languageLabel")} />
        <TelegramSignInButton
          loginUrl={loginUrl}
          label={t("continueWithTelegram")}
          notConfiguredHint={t("notConfigured")}
        />
        <p className="px-1 text-center text-xs leading-4 text-ink-tertiary">{t("privacyNotice")}</p>
      </section>
    </main>
  );
}
