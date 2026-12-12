import { useTranslations } from "next-intl";
import type { SessionUser } from "@/entities/session";
import type { RecentVisitItem } from "@/entities/visit";
import { LocaleSwitcher } from "@/features/locale-switch";
import { SignOutButton } from "@/features/sign-out";
import { ButtonLink, Plus } from "@/shared/ui";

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

function formatVisitDate(iso: string, locale: string): string {
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

export function HomePage({ user, locale, recentVisits }: HomePageProps) {
  const t = useTranslations("home");
  const tSignIn = useTranslations("signIn");
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  const isAdmin = user.role === "admin";

  const gpsLabel = (visit: RecentVisitItem) => {
    if (visit.gpsStatus === "near") return t("gpsNear");
    if (visit.gpsStatus === "far") return t("gpsFar");
    if (visit.gpsStatus === "weak") return t("gpsWeak");
    return t("gpsNone");
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-between px-5 pt-10 pb-9">
      <div className="flex w-full flex-col gap-6">
        <section className="flex flex-col items-center gap-4 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-6 text-center">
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

          <div className="flex w-full flex-col gap-2.5 pt-2">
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
              <>
                <ButtonLink
                  href={`/${locale}/admin/visits`}
                  variant="secondary"
                  size="mobile"
                  fullWidth
                >
                  {t("openAdminVisits")}
                </ButtonLink>
                <ButtonLink
                  href={`/${locale}/admin/geo`}
                  variant="secondary"
                  size="mobile"
                  fullWidth
                >
                  {t("openAdminGeo")}
                </ButtonLink>
              </>
            ) : null}
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("recentVisitsHeading")}
          </h2>
          <div className="overflow-hidden rounded-[var(--radius-mobile-card)] border border-hairline bg-bg">
            {recentVisits.length === 0 ? (
              <p className="p-4 text-sm text-ink-secondary">{t("recentVisitsEmpty")}</p>
            ) : (
              <ul className="divide-y divide-hairline">
                {recentVisits.map((visit) => (
                  <li key={visit.id} className="flex flex-col gap-0.5 px-4 py-3">
                    <p className="truncate text-[15px] leading-5 font-medium text-ink">
                      {visit.outletName}
                    </p>
                    <p className="text-[13px] leading-[18px] text-ink-secondary">
                      {formatVisitDate(visit.createdAt, locale)} · {gpsLabel(visit)} ·{" "}
                      {t("photoCount", { count: visit.photoCount })}
                    </p>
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
