import Link from "next/link";
import { useTranslations } from "next-intl";
import type { SessionUser } from "@/entities/session";
import type { TeamUserFilters, TeamUserSummary } from "@/entities/user";
import { TeamMemberActions } from "@/features/manage-team";
import { formatMarketDateTime } from "@/shared/lib";
import { Button, ButtonLink, ChevronRight, Select, TextField } from "@/shared/ui";
import { AdminShell } from "@/widgets/admin-shell";

interface AdminTeamPageProps {
  user: SessionUser;
  locale: string;
  filters: TeamUserFilters;
  members: TeamUserSummary[];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getInitials(firstName: string, lastName: string | null): string {
  const first = firstName.trim().charAt(0);
  const last = lastName?.trim().charAt(0) ?? "";
  return `${first}${last}`.toUpperCase() || "?";
}

function parseHttpsUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

export function AdminTeamPage({ user, locale, filters, members }: AdminTeamPageProps) {
  const t = useTranslations("admin.team");
  const tHome = useTranslations("home");

  const basePath = `/${locale}/admin/team`;
  const allOption = { value: "", label: t("filters.all") };

  const roleOptions = [
    allOption,
    { value: "admin", label: tHome("roleAdmin") },
    { value: "agent", label: tHome("roleAgent") },
  ];

  const statusOptions = [
    allOption,
    { value: "active", label: t("status.active") },
    { value: "blocked", label: t("status.blocked") },
  ];

  const adminCount = members.filter((m) => m.role === "admin" && m.status === "active").length;
  const agentCount = members.filter((m) => m.role === "agent" && m.status === "active").length;
  const blockedCount = members.filter((m) => m.status === "blocked").length;

  return (
    <AdminShell user={user} locale={locale} active="team">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9">
            {t("title")}
          </h1>
          <p className="text-[15px] leading-5 text-ink-secondary">{t("subtitle")}</p>
        </header>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-3.5">
            <dt className="text-xs text-ink-secondary">{t("stats.total")}</dt>
            <dd className="mt-1 text-xl font-semibold text-ink">{members.length}</dd>
          </div>
          <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-3.5">
            <dt className="text-xs text-ink-secondary">{t("stats.admins")}</dt>
            <dd className="mt-1 text-xl font-semibold text-ink">{adminCount}</dd>
          </div>
          <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-3.5">
            <dt className="text-xs text-ink-secondary">{t("stats.agents")}</dt>
            <dd className="mt-1 text-xl font-semibold text-ink">{agentCount}</dd>
          </div>
          <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-3.5">
            <dt className="text-xs text-ink-secondary">{t("stats.blocked")}</dt>
            <dd className="mt-1 text-xl font-semibold text-ink">{blockedCount}</dd>
          </div>
        </dl>

        <form
          method="get"
          action={basePath}
          className="grid grid-cols-1 gap-3 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-3.5 sm:grid-cols-2 sm:p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
        >
          <TextField
            name="q"
            label={t("filters.search")}
            defaultValue={filters.q ?? ""}
            placeholder={t("filters.searchPlaceholder")}
          />
          <Select
            name="role"
            label={t("filters.role")}
            defaultValue={filters.role ?? ""}
            options={roleOptions}
          />
          <Select
            name="status"
            label={t("filters.status")}
            defaultValue={filters.status ?? ""}
            options={statusOptions}
          />
          <div className="flex items-end gap-2">
            <Button type="submit" variant="primary" size="desktop">
              {t("filters.apply")}
            </Button>
            <ButtonLink href={basePath} variant="secondary" size="desktop">
              {t("filters.reset")}
            </ButtonLink>
          </div>
        </form>

        <div className="overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-bg">
          {members.length === 0 ? (
            <p className="p-6 text-sm text-ink-secondary">{t("empty")}</p>
          ) : (
            <ul className="divide-y divide-hairline">
              {members.map((member) => {
                const fullName = [member.firstName, member.lastName].filter(Boolean).join(" ");
                const safeAvatar = parseHttpsUrl(member.photoUrl);
                const visitsHref =
                  member.visitCount > 0 && UUID_RE.test(member.id)
                    ? `/${locale}/admin/visits?agent=${member.id}`
                    : null;

                return (
                  <li
                    key={member.id}
                    className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between ${
                      member.status === "blocked" ? "bg-bg-grouped" : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      {safeAvatar ? (
                        // biome-ignore lint/performance/noImgElement: external Telegram avatar rendered directly
                        <img
                          src={safeAvatar}
                          alt={fullName}
                          width={40}
                          height={40}
                          className="mt-0.5 size-10 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div
                          className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-fill text-sm font-semibold text-ink"
                          aria-hidden="true"
                        >
                          {getInitials(member.firstName, member.lastName)}
                        </div>
                      )}

                      <div className="flex min-w-0 flex-col gap-0.5">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="truncate text-[15px] leading-5 font-medium text-ink">
                            {fullName}
                          </span>
                          <span className="text-xs font-medium text-ink-secondary">
                            {member.role === "admin" ? tHome("roleAdmin") : tHome("roleAgent")}
                          </span>
                          {member.status === "blocked" ? (
                            <span className="text-xs font-semibold text-danger">
                              · {t("status.blocked")}
                            </span>
                          ) : null}
                        </div>

                        <p className="text-[13px] leading-[18px] text-ink-secondary">
                          {member.username ? `@${member.username} · ` : ""}
                          ID {member.telegramId} ·{" "}
                          {t("lastLogin", {
                            date: formatMarketDateTime(member.lastLoginAt, locale),
                          })}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                          {visitsHref ? (
                            <Link
                              href={visitsHref}
                              className="inline-flex min-h-[44px] items-center gap-1 font-medium text-accent hover:underline"
                            >
                              <span>{t("visitCount", { count: member.visitCount })}</span>
                              <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
                            </Link>
                          ) : (
                            <span className="text-ink-secondary">
                              {t("visitCount", { count: 0 })}
                            </span>
                          )}
                          {member.lastVisitAt ? (
                            <span className="text-ink-secondary">
                              {t("lastVisit", {
                                date: formatMarketDateTime(member.lastVisitAt, locale),
                              })}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <TeamMemberActions
                        memberId={member.id}
                        role={member.role}
                        status={member.status}
                        isCurrentUser={member.id === user.id}
                        isBootstrapAdmin={member.isBootstrapAdmin}
                        labels={{
                          you: t("actions.you"),
                          ownerProtected: t("actions.owner"),
                          makeAdmin: t("actions.makeAdmin"),
                          makeAgent: t("actions.makeAgent"),
                          block: t("actions.block"),
                          confirmBlock: t("actions.confirmBlock"),
                          cancel: t("actions.cancel"),
                          unblock: t("actions.unblock"),
                          actionFailed: t("actions.failed"),
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
