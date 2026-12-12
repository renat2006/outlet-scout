import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { SessionUser } from "@/entities/session";
import { AdminSidebar } from "./AdminSidebar";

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
      <AdminSidebar
        locale={locale}
        active={active}
        fullName={fullName}
        roleLabel={tHome("roleAdmin")}
        languageLabel={tSignIn("languageLabel")}
        signOutLabel={tHome("signOut")}
        navLabels={{
          label: t("nav.label"),
          visits: t("nav.visits"),
          geo: t("nav.geo"),
          team: t("nav.team"),
          soon: t("nav.soon"),
        }}
      />

      <main className="min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
