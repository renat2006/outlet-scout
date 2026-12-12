"use client";

import Link from "next/link";
import { useState } from "react";
import { LocaleSwitcher } from "@/features/locale-switch";
import { SignOutButton } from "@/features/sign-out";
import { ChevronDown, Globe, MapIcon, Store, Users } from "@/shared/ui";

interface AdminSidebarProps {
  locale: string;
  active: "visits" | "geo" | "team";
  fullName: string;
  roleLabel: string;
  languageLabel: string;
  signOutLabel: string;
  navLabels: {
    label: string;
    visits: string;
    geo: string;
    team: string;
  };
}

export function AdminSidebar({
  locale,
  active,
  fullName,
  roleLabel,
  languageLabel,
  signOutLabel,
  navLabels,
}: AdminSidebarProps) {
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <aside className="flex flex-col gap-3 border-b border-hairline bg-bg px-4 py-3 lg:sticky lg:top-0 lg:h-dvh lg:justify-between lg:gap-4 lg:border-r lg:border-b-0 lg:p-4">
      <div className="flex flex-col gap-2.5 lg:gap-4">
        <div className="flex items-center justify-between gap-2">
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

          <button
            type="button"
            aria-expanded={accountOpen}
            onClick={() => setAccountOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-desktop-control)] border border-hairline bg-bg px-3 text-sm font-medium text-ink hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent lg:hidden"
          >
            <span className="max-w-[120px] truncate">{fullName}</span>
            <ChevronDown
              className={`size-4 shrink-0 text-ink-secondary transition-transform ${
                accountOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <nav
          aria-label={navLabels.label}
          className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:items-stretch lg:overflow-visible lg:px-0"
        >
          <Link
            href={`/${locale}/admin/visits`}
            aria-current={active === "visits" ? "page" : undefined}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-desktop-control)] px-2.5 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-accent sm:gap-2 sm:px-3 sm:text-sm ${
              active === "visits"
                ? "bg-accent-soft text-accent"
                : "text-ink-secondary hover:bg-fill hover:text-ink"
            }`}
          >
            <MapIcon className="size-4 shrink-0" aria-hidden="true" />
            {navLabels.visits}
          </Link>

          <Link
            href={`/${locale}/admin/geo`}
            aria-current={active === "geo" ? "page" : undefined}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-desktop-control)] px-2.5 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-accent sm:gap-2 sm:px-3 sm:text-sm ${
              active === "geo"
                ? "bg-accent-soft text-accent"
                : "text-ink-secondary hover:bg-fill hover:text-ink"
            }`}
          >
            <Globe className="size-4 shrink-0" aria-hidden="true" />
            {navLabels.geo}
          </Link>

          <Link
            href={`/${locale}/admin/team`}
            aria-current={active === "team" ? "page" : undefined}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-desktop-control)] px-2.5 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-accent sm:gap-2 sm:px-3 sm:text-sm ${
              active === "team"
                ? "bg-accent-soft text-accent"
                : "text-ink-secondary hover:bg-fill hover:text-ink"
            }`}
          >
            <Users className="size-4 shrink-0" aria-hidden="true" />
            {navLabels.team}
          </Link>
        </nav>
      </div>

      <div
        className={`${
          accountOpen ? "flex" : "hidden"
        } flex-col gap-2.5 border-t border-hairline pt-3 lg:flex lg:pt-4`}
      >
        <div className="px-1">
          <p className="truncate text-sm font-medium text-ink">{fullName}</p>
          <p className="text-xs text-ink-secondary">{roleLabel}</p>
        </div>
        <LocaleSwitcher label={languageLabel} />
        <SignOutButton locale={locale} label={signOutLabel} size="desktop" />
      </div>
    </aside>
  );
}
