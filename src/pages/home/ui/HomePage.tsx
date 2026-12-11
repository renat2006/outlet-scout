import { useTranslations } from "next-intl";
import type { SessionUser } from "@/entities/session";
import { LocaleSwitcher } from "@/features/locale-switch";
import { SignOutButton } from "@/features/sign-out";
import { Button, ButtonLink } from "@/shared/ui";

interface HomePageProps {
  user: SessionUser;
  locale: string;
}

function getInitials(firstName: string, lastName: string | null): string {
  const first = firstName.trim().charAt(0);
  const last = lastName?.trim().charAt(0) ?? "";
  return `${first}${last}`.toUpperCase() || "?";
}

export function HomePage({ user, locale }: HomePageProps) {
  const t = useTranslations("home");
  const tSignIn = useTranslations("signIn");
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  const isAdmin = user.role === "admin";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-between px-5 pt-14 pb-9">
      <section className="flex w-full flex-col gap-6">
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-6 text-center">
          {user.photoUrl ? (
            // biome-ignore lint/performance/noImgElement: external Telegram avatar URL is rendered directly without Next image optimization
            <img
              src={user.photoUrl}
              alt={fullName}
              width={56}
              height={56}
              className="size-14 rounded-full object-cover"
            />
          ) : (
            <div
              className="flex size-14 items-center justify-center rounded-full bg-fill text-[18px] font-semibold text-ink"
              aria-hidden="true"
            >
              {getInitials(user.firstName, user.lastName)}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-ink">
              {t("greeting", { name: user.firstName })}
            </h1>
            <p className="text-[15px] leading-5 text-ink-secondary">
              {isAdmin ? t("roleAdmin") : t("roleAgent")}
            </p>
            {user.username ? (
              <p className="text-[13px] leading-[18px] text-ink-secondary">@{user.username}</p>
            ) : null}
          </div>

          <div className="flex w-full flex-col gap-2 pt-2">
            {isAdmin ? (
              <ButtonLink href={`/${locale}/admin/geo`} variant="primary" size="mobile" fullWidth>
                {t("openAdminGeo")}
              </ButtonLink>
            ) : (
              <>
                <Button
                  variant="primary"
                  size="mobile"
                  fullWidth
                  disabled
                  aria-describedby="home-soon-hint"
                >
                  {t("newVisitSoon")}
                </Button>
                <p id="home-soon-hint" className="text-[13px] leading-[18px] text-ink-secondary">
                  {t("soonHint")}
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="flex w-full flex-col gap-3 pt-6">
        <LocaleSwitcher label={tSignIn("languageLabel")} />
        <SignOutButton locale={locale} label={t("signOut")} />
      </section>
    </main>
  );
}
