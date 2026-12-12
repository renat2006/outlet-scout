import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { SessionUser } from "@/entities/session";
import { AdminSidebar } from "./AdminSidebar";

interface AdminShellProps {
  user: SessionUser;
  locale: string;
  active: "visits" | "geo" | "team";
  children: ReactNode;
}

export function AdminShell({ user, locale, active, children }: AdminShellProps) {
  const t = useTranslations("admin");
  const tHome = useTranslations("home");
  const tSignIn = useTranslations("signIn");
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");

  return (
    <div
      className={
        active === "visits"
          ? "flex h-dvh flex-col overflow-hidden bg-bg-grouped lg:grid lg:grid-cols-[212px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)] [&:has([data-expanded-map])>aside]:hidden [&>aside]:max-h-[40dvh] [&>aside]:shrink-0 [&>aside]:overflow-y-auto lg:[&>aside]:max-h-full"
          : "min-h-dvh bg-bg-grouped lg:grid lg:grid-cols-[232px_minmax(0,1fr)]"
      }
    >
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
        }}
      />

      <main
        className={
          active === "visits"
            ? "min-h-0 min-w-0 flex-1 p-3 sm:p-4 xl:p-5"
            : "min-w-0 p-4 sm:p-6 lg:p-8"
        }
      >
        {children}
      </main>
    </div>
  );
}
