import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { SessionUser } from "@/entities/session";
import { LocaleSwitcher } from "@/features/locale-switch";
import { SignOutButton } from "@/features/sign-out";
import { Globe, MapIcon, Store, Users } from "@/shared/ui";

interface AdminShellProps {
  user: SessionUser;
  locale: string;
  active: "visits" | "geo";
  children: ReactNode;
}

export function AdminShell({ user, locale, active, children }: AdminShellProps) {
  const t = useTranslations("admin");
  const tHome = useTranslations("home");
  const tSignIn = useTranslations("signIn");
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return (
    <div className="min-h-dvh bg-bg-grouped lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 border-b border-hairline bg-bg p-4 lg:sticky lg:top-0 lg:h-dvh lg:justify-between lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-4">
          <Link
            href={`/${locale}/app`}
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--radius-desktop-control)] px-2 text-base font-semibold text-ink hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-desktop-control)] bg-accent text-white"
              aria-hidden="true"
            >
              <Store className="size-4" strokeWidth={2} />
            </span>
            <span>Outlet Scout</span>
          </Link>

          <nav aria-label={t("nav.label")} className="flex flex-wrap gap-1 lg:flex-col">
            <Link
              href={`/${locale}/admin/visits`}
              aria-current={active === "visits" ? "page" : undefined}
              className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--radius-desktop-control)] px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
                active === "visits"
                  ? "bg-accent-soft text-accent"
                  : "text-ink-secondary hover:bg-fill hover:text-ink"
              }`}
            >
              <MapIcon className="size-4 shrink-0" aria-hidden="true" />
              {t("nav.visits")}
            </Link>

            <Link
              href={`/${locale}/admin/geo`}
              aria-current={active === "geo" ? "page" : undefined}
              className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-[var(--radius-desktop-control)] px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
                active === "geo"
                  ? "bg-accent-soft text-accent"
                  : "text-ink-secondary hover:bg-fill hover:text-ink"
              }`}
            >
              <Globe className="size-4 shrink-0" aria-hidden="true" />
              {t("nav.geo")}
            </Link>

            <span
              aria-disabled="true"
              className="inline-flex min-h-[44px] items-center justify-between gap-2 rounded-[var(--radius-desktop-control)] px-3 text-sm text-ink-secondary opacity-70"
            >
              <span className="inline-flex items-center gap-2.5">
                <Users className="size-4 shrink-0" aria-hidden="true" />
                {t("nav.team")}
              </span>
              <span className="text-xs text-ink-secondary">{t("nav.soon")}</span>
            </span>
          </nav>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-hairline pt-4">
          <div className="px-1">
            <p className="truncate text-sm font-medium text-ink">{fullName}</p>
            <p className="text-xs text-ink-secondary">{tHome("roleAdmin")}</p>
          </div>
          <LocaleSwitcher label={tSignIn("languageLabel")} />
          <SignOutButton locale={locale} label={tHome("signOut")} size="desktop" />
        </div>
      </aside>

      <main className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
