import Link from "next/link";
import { useTranslations } from "next-intl";
import type { SessionUser } from "@/entities/session";
import type { RecentVisitItem } from "@/entities/visit";
import { LocaleSwitcher } from "@/features/locale-switch";
import { SignOutButton } from "@/features/sign-out";
import { formatMarketDateTime } from "@/shared/lib";
import { ButtonLink, ChevronRight, Plus } from "@/shared/ui";

interface HomePageProps {
  user: SessionUser;
  locale: string;
  recentVisits: RecentVisitItem[];
}

function getInitials(firstName: string, lastName: string | null): string {
  const first = firstName.trim().charAt(0);
  const last = lastName?.trim().charAt(0) ?? "";
  return `${first}${last}`.toUpperCase() || "?";
}

export function HomePage({ user, locale, recentVisits }: HomePageProps) {
  const t = useTranslations("home");
  const tSignIn = useTranslations("signIn");
  const tStep2 = useTranslations("visit.step2");
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  const isAdmin = user.role === "admin";

  const gpsLabel = (visit: RecentVisitItem) => {
    if (visit.gpsStatus === "near") return t("gpsNear");
    if (visit.gpsStatus === "far") return t("gpsFar");
    if (visit.gpsStatus === "weak") return t("gpsWeak");
    return t("gpsNone");
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-between px-5 pt-7 pb-8">
      <div className="flex w-full flex-col gap-5">
        <section className="flex flex-col items-center gap-3.5 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-5 text-center">
          {user.photoUrl ? (
            // biome-ignore lint/performance/noImgElement: external Telegram avatar URL is rendered directly without Next image optimization
            <img
              src={user.photoUrl}
              alt={fullName}
              width={48}
              height={48}
              className="size-12 rounded-full object-cover"
            />
          ) : (
            <div
              className="flex size-12 items-center justify-center rounded-full bg-fill text-[16px] font-semibold text-ink"
              aria-hidden="true"
            >
              {getInitials(user.firstName, user.lastName)}
            </div>
          )}

          <div className="flex flex-col gap-0.5">
            <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.02em] text-ink">
              {t("greeting", { name: user.firstName })}
            </h1>
            <p className="text-[14px] leading-5 text-ink-secondary">
              {isAdmin ? t("roleAdmin") : t("roleAgent")}
              {user.username ? ` · @${user.username}` : ""}
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 pt-1">
            <ButtonLink
              href={`/${locale}/visit/new`}
              variant="primary"
              size="mobile"
              fullWidth
              icon={<Plus className="size-5 shrink-0" aria-hidden="true" />}
            >
              {t("newVisit")}
            </ButtonLink>
            {isAdmin ? (
              <div className="grid w-full grid-cols-1 gap-1.5 pt-1">
                <ButtonLink
                  href={`/${locale}/admin/visits`}
                  variant="secondary"
                  size="desktop"
                  fullWidth
                >
                  {t("openAdminVisits")}
                </ButtonLink>
                <div className="grid grid-cols-2 gap-1.5">
                  <ButtonLink
                    href={`/${locale}/admin/geo`}
                    variant="secondary"
                    size="desktop"
                    fullWidth
                  >
                    {t("openAdminGeo")}
                  </ButtonLink>
                  <ButtonLink
                    href={`/${locale}/admin/team`}
                    variant="secondary"
                    size="desktop"
                    fullWidth
                  >
                    {t("openAdminTeam")}
                  </ButtonLink>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("recentVisitsHeading")}
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-mobile-card)] border border-hairline bg-bg">
            {recentVisits.length === 0 ? (
              <div className="flex flex-col gap-1 p-4">
                <p className="text-sm font-medium text-ink">{t("recentVisitsEmpty")}</p>
                <p className="text-[13px] leading-[18px] text-ink-secondary">
                  {t("recentVisitsHint")}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-hairline">
                {recentVisits.map((visit) => (
                  <li key={visit.id}>
                    <Link
                      href={`/${locale}/visit/${visit.id}`}
                      className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                    >
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[15px] leading-5 font-medium text-ink">
                            {visit.outletName}
                          </span>
                          <span className="shrink-0 text-xs font-medium text-ink-tertiary">
                            {t(`review.${visit.reviewStatus}`)}
                          </span>
                        </span>
                        {visit.mallName &&
                        !visit.outletName.toLowerCase().includes(visit.mallName.toLowerCase()) ? (
                          <span className="truncate text-xs leading-4 text-ink-secondary">
                            {visit.mallName}
                          </span>
                        ) : null}
                        <span className="truncate text-[13px] leading-[18px] text-ink-secondary">
                          {formatMarketDateTime(visit.createdAt, locale, visit.countryTimezone)} ·{" "}
                          {visit.salesTotal}/{visit.salesInstallment} {tStep2("pcsUnit")} ·{" "}
                          {gpsLabel(visit)} · {t("photoCount", { count: visit.photoCount })}
                        </span>
                      </span>
                      <ChevronRight
                        className="size-4 shrink-0 text-ink-tertiary"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section className="flex w-full flex-col gap-3 pt-6">
        <LocaleSwitcher label={tSignIn("languageLabel")} />
        <SignOutButton locale={locale} label={t("signOut")} />
      </section>
    </main>
  );
}
