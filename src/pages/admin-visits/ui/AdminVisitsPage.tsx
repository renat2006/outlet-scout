import Link from "next/link";
import { useTranslations } from "next-intl";
import { localizedName } from "@/entities/geo";
import type { OutletListItem } from "@/entities/outlet";
import type { SessionUser } from "@/entities/session";
import type {
  AdminFilterOptions,
  AdminVisitDetail,
  AdminVisitFilters,
  AdminVisitListItem,
} from "@/entities/visit";
import { formatDistanceCompact, formatMarketDateTime } from "@/shared/lib";
import { Download } from "@/shared/ui";
import { AdminShell } from "@/widgets/admin-shell";
import { VisitsMap } from "@/widgets/visits-map";
import { VisitDetailDrawer } from "./VisitDetailDrawer";
import { VisitsFilterForm } from "./VisitsFilterForm";
import { VisitsSplitLayout } from "./VisitsSplitLayout";

interface AdminVisitsPageProps {
  user: SessionUser;
  locale: string;
  filters: AdminVisitFilters;
  filterOptions: AdminFilterOptions;
  visits: AdminVisitListItem[];
  targetOutlets: OutletListItem[];
  selectedVisit: AdminVisitDetail | null;
}

function buildFilterQuery(filters: AdminVisitFilters): string {
  const params = new URLSearchParams();
  if (filters.view) params.set("view", filters.view);
  if (filters.city) params.set("city", filters.city);
  if (filters.mall) params.set("mall", filters.mall);
  if (filters.agent) params.set("agent", filters.agent);
  if (filters.brand) params.set("brand", filters.brand);
  if (filters.provider) params.set("provider", filters.provider);
  if (filters.noProvider) params.set("noProvider", filters.noProvider);
  if (filters.gps) params.set("gps", filters.gps);
  if (filters.review) params.set("review", filters.review);
  if (filters.q) params.set("q", filters.q);
  return params.toString();
}

function buildVisitsHref(locale: string, filters: AdminVisitFilters, visitId?: string): string {
  const params = new URLSearchParams(buildFilterQuery(filters));
  if (visitId) params.set("visit", visitId);
  const query = params.toString();
  return query ? `/${locale}/admin/visits?${query}` : `/${locale}/admin/visits`;
}

function buildExportCsvHref(locale: string, filters: AdminVisitFilters): string {
  const params = new URLSearchParams(buildFilterQuery(filters));
  params.set("locale", locale);
  return `/api/visits/export?${params.toString()}`;
}

export function AdminVisitsPage({
  user,
  locale,
  filters,
  filterOptions,
  visits,
  targetOutlets,
  selectedVisit,
}: AdminVisitsPageProps) {
  const t = useTranslations("admin.visits");
  const tUnit = useTranslations("visit.step2");

  const allOption = { value: "", label: t("filters.all") };

  const cityOptions = [
    allOption,
    ...filterOptions.cities.map((city) => ({
      value: city.id,
      label: localizedName(city.nameI18n, locale),
    })),
  ];

  const filteredMalls = filters.city
    ? filterOptions.malls.filter((m) => m.cityId === filters.city)
    : filterOptions.malls;

  const mallOptions = [
    allOption,
    ...filteredMalls.map((mall) => ({
      value: mall.id,
      label: mall.name,
    })),
  ];

  const agentOptions = [
    allOption,
    ...filterOptions.agents.map((agent) => ({
      value: agent.id,
      label: agent.username ? `${agent.name} (@${agent.username})` : agent.name,
    })),
  ];

  const brandOptions = [
    allOption,
    ...filterOptions.brands.map((brand) => ({ value: brand.slug, label: brand.name })),
  ];

  const providerOptions = [
    allOption,
    { value: "__none__", label: t("filters.withoutAnyInstallments") },
    ...filterOptions.providers.map((provider) => ({
      value: provider.slug,
      label: provider.name,
    })),
  ];

  const excludeProviderOptions = [
    allOption,
    ...filterOptions.providers.map((provider) => ({
      value: provider.slug,
      label: provider.name,
    })),
  ];

  const gpsOptions = [
    allOption,
    { value: "near", label: t("gps.near") },
    { value: "far", label: t("gps.far") },
    { value: "weak", label: t("gps.weak") },
    { value: "none", label: t("gps.none") },
  ];

  const reviewOptions = [
    allOption,
    { value: "new", label: t("review.new") },
    { value: "verified", label: t("review.verified") },
    { value: "flagged", label: t("review.flagged") },
  ];

  const gpsLabel = (visit: AdminVisitListItem) => {
    if (visit.gpsStatus === "near") {
      return visit.distanceM !== null
        ? `${t("gps.near")} (${formatDistanceCompact(visit.distanceM, locale)})`
        : t("gps.near");
    }
    if (visit.gpsStatus === "far") {
      return visit.distanceM !== null
        ? `${t("gps.far")} (${formatDistanceCompact(visit.distanceM, locale)})`
        : t("gps.far");
    }
    if (visit.gpsStatus === "weak") return t("gps.weak");
    return t("gps.none");
  };

  const latestVisitByOutlet = new Map<string, AdminVisitListItem>();
  let newCount = 0;
  let verifiedCount = 0;
  let flaggedCount = 0;
  for (const visit of visits) {
    if (!latestVisitByOutlet.has(visit.outletId)) {
      latestVisitByOutlet.set(visit.outletId, visit);
    }
    if (visit.reviewStatus === "new") newCount += 1;
    else if (visit.reviewStatus === "verified") verifiedCount += 1;
    else if (visit.reviewStatus === "flagged") flaggedCount += 1;
  }

  let dedupedMonthlyTotal = 0;
  let dedupedMonthlyInstallment = 0;
  for (const latest of latestVisitByOutlet.values()) {
    dedupedMonthlyTotal += latest.salesTotal;
    dedupedMonthlyInstallment += latest.salesInstallment;
  }
  const weightedSharePct =
    dedupedMonthlyTotal > 0
      ? Math.round((dedupedMonthlyInstallment / dedupedMonthlyTotal) * 100)
      : null;

  const qNormalized = filters.q?.trim().toLowerCase() ?? "";
  const mallFilteredOutlets = filters.mall
    ? targetOutlets.filter((item) => item.mallId === filters.mall)
    : targetOutlets;

  const matchingTargetOutlets = qNormalized
    ? mallFilteredOutlets.filter(
        (item) =>
          item.storeName.toLowerCase().includes(qNormalized) ||
          (item.mallName?.toLowerCase().includes(qNormalized) ?? false) ||
          (item.floor?.toLowerCase().includes(qNormalized) ?? false) ||
          (item.unitNo?.toLowerCase().includes(qNormalized) ?? false),
      )
    : mallFilteredOutlets;

  const hasVisitOnlyFilter = Boolean(
    filters.view ||
      filters.agent ||
      filters.brand ||
      filters.provider ||
      filters.noProvider ||
      filters.gps ||
      filters.review,
  );

  const unvisitedOutlets = hasVisitOnlyFilter
    ? []
    : matchingTargetOutlets
        .filter((outlet) => !outlet.visited)
        .map((outlet) => ({
          outletId: outlet.id,
          lat: outlet.lat,
          lng: outlet.lng,
          label: outlet.storeName,
          subtitle:
            [outlet.mallName, outlet.floor, outlet.unitNo].filter(Boolean).join(" · ") || null,
        }));

  const visitedOutletCount = hasVisitOnlyFilter
    ? latestVisitByOutlet.size
    : matchingTargetOutlets.length - unvisitedOutlets.length;
  const targetOutletCount = matchingTargetOutlets.length;
  const coveragePct =
    !hasVisitOnlyFilter && targetOutletCount > 0
      ? Math.min(100, Math.round((visitedOutletCount / targetOutletCount) * 100))
      : null;

  const activeCity =
    (filters.city ? filterOptions.cities.find((city) => city.id === filters.city) : undefined) ??
    filterOptions.cities[0];

  const mapCenter = activeCity
    ? {
        lat: activeCity.centerLat,
        lng: activeCity.centerLng,
        zoom: activeCity.defaultZoom,
      }
    : { lat: -6.2088, lng: 106.8456, zoom: 11 };

  const mapPoints = visits.map((visit) => ({
    id: visit.id,
    outletId: visit.outletId,
    lat: visit.lat,
    lng: visit.lng,
    label: visit.outletName,
    reviewStatus: visit.reviewStatus,
  }));

  const basePath = `/${locale}/admin/visits`;
  const baseQuery = buildFilterQuery(filters);
  const exportHref = buildExportCsvHref(locale, filters);

  const selectedIndex = selectedVisit
    ? visits.findIndex((item) => item.id === selectedVisit.id)
    : -1;
  const prevVisit = selectedIndex > 0 ? visits[selectedIndex - 1] : undefined;
  const nextVisit =
    selectedIndex >= 0 && selectedIndex < visits.length - 1 ? visits[selectedIndex + 1] : undefined;

  const activeDropdownCount = [
    filters.city,
    filters.mall,
    filters.agent,
    filters.brand,
    filters.provider,
    filters.noProvider,
    filters.gps,
    filters.review,
  ].filter(Boolean).length;

  const incompatibleView =
    ((filters.view === "cash" || filters.view === "potential") &&
      filters.provider &&
      filters.provider !== "__none__") ||
    (filters.view === "queue" && filters.review === "verified");
  const hasConflictingProvider = Boolean(
    filters.provider && filters.noProvider && filters.provider === filters.noProvider,
  );

  const listSlot = (
    <div className="overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-bg">
      {visits.length === 0 ? (
        <p className="p-6 text-sm text-ink-secondary">{t("empty")}</p>
      ) : (
        <ul className="divide-y divide-hairline">
          {visits.map((visit) => {
            const selected = selectedVisit?.id === visit.id;
            const sharePercent =
              visit.salesTotal > 0
                ? Math.round((visit.salesInstallment / visit.salesTotal) * 100)
                : null;
            const floorUnit = [visit.floor, visit.unitNo].filter(Boolean).join(" · ") || null;
            const metaLine = [
              visit.mallName,
              floorUnit,
              localizedName(visit.cityName, locale),
              visit.agentName,
              formatMarketDateTime(visit.createdAt, locale, visit.countryTimezone),
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <li key={visit.id}>
                <Link
                  href={buildVisitsHref(locale, filters, visit.id)}
                  scroll={false}
                  aria-current={selected ? "true" : undefined}
                  className={`flex min-h-[60px] flex-col gap-1 px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
                    selected ? "bg-accent-soft" : "hover:bg-fill"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="line-clamp-2 text-[15px] leading-5 font-semibold wrap-anywhere text-ink">
                      {visit.outletName}
                    </span>
                    <span className="shrink-0 text-xs font-medium text-ink-secondary">
                      {t(`review.${visit.reviewStatus}`)}
                    </span>
                  </div>
                  <p className="text-[13px] leading-[18px] wrap-anywhere text-ink-secondary">
                    {metaLine}
                  </p>
                  <p className="text-[13px] leading-[18px] text-ink-secondary">
                    <span className="font-medium tabular-nums text-ink">
                      {visit.installmentStatus !== "yes"
                        ? t(visit.installmentStatus === "no" ? "cashSales" : "unknownSales", {
                            total: visit.salesTotal,
                            unit: tUnit("pcsUnit"),
                          })
                        : sharePercent !== null
                          ? t("salesSummary", {
                              total: visit.salesTotal,
                              installment: visit.salesInstallment,
                              unit: tUnit("pcsUnit"),
                              percent: sharePercent,
                            })
                          : t("salesSummaryZero", {
                              total: visit.salesTotal,
                              installment: visit.salesInstallment,
                              unit: tUnit("pcsUnit"),
                            })}
                    </span>
                  </p>
                  <p className="text-xs leading-5 text-ink-secondary">
                    {gpsLabel(visit)} · {t("photoCount", { count: visit.photoCount })}
                    {visit.hasAudio ? ` · ${t("hasAudio")}` : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  const mapSlot = (
    <VisitsMap
      points={mapPoints}
      unvisitedOutlets={unvisitedOutlets}
      selectedId={selectedVisit?.id}
      center={mapCenter}
      basePath={basePath}
      baseQuery={baseQuery}
    />
  );

  return (
    <AdminShell user={user} locale={locale} active="visits">
      <VisitsSplitLayout
        header={
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="text-[20px] leading-7 font-semibold tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9">
                {t("title")}
              </h1>
              <p className="text-sm text-ink-secondary">{t("count", { count: visits.length })}</p>
            </div>

            <a
              href={exportHref}
              aria-label={t("exportCsv")}
              title={t("exportCsv")}
              download
              className="inline-flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-[var(--radius-desktop-control)] border border-hairline bg-bg px-3.5 text-sm font-medium text-ink transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Download className="size-4 shrink-0" aria-hidden="true" />
              <span className="max-sm:sr-only">{t("exportCsv")}</span>
            </a>
          </header>
        }
        stats={
          <dl className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
            <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-2.5 sm:p-3.5">
              <dt className="text-xs text-ink-secondary">
                {t(hasVisitOnlyFilter ? "kpi.matches" : "kpi.coverage")}
              </dt>
              <dd className="mt-1 text-lg leading-5 font-semibold tabular-nums sm:text-xl text-ink">
                {!hasVisitOnlyFilter && targetOutletCount > 0
                  ? `${visitedOutletCount} / ${targetOutletCount}`
                  : visitedOutletCount}
              </dd>
              <dd className="mt-0.5 text-xs text-ink-secondary max-sm:sr-only">
                {coveragePct !== null
                  ? t("kpi.coverageHint", {
                      percent: coveragePct,
                      unvisited: unvisitedOutlets.length,
                    })
                  : t("kpi.uniqueStoresHint")}
              </dd>
            </div>

            <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-2.5 sm:p-3.5">
              <dt className="text-xs text-ink-secondary">{t("kpi.monthlyVolume")}</dt>
              <dd className="mt-1 text-lg leading-5 font-semibold tabular-nums sm:text-xl text-ink">
                {dedupedMonthlyTotal.toLocaleString(locale)} {tUnit("pcsUnit")}
              </dd>
              <dd className="mt-0.5 text-xs text-ink-secondary max-sm:sr-only">
                {t("kpi.dedupedLatestHint")}
              </dd>
            </div>

            <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-2.5 sm:p-3.5">
              <dt className="text-xs text-ink-secondary">{t("kpi.installmentShare")}</dt>
              <dd className="mt-1 text-lg leading-5 font-semibold tabular-nums sm:text-xl text-ink">
                {weightedSharePct !== null ? `${weightedSharePct}%` : "—"}
              </dd>
              <dd className="mt-0.5 text-xs text-ink-secondary max-sm:sr-only">
                {dedupedMonthlyInstallment.toLocaleString(locale)} {tUnit("pcsUnit")}
              </dd>
            </div>

            <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-2.5 sm:p-3.5">
              <dt className="text-xs text-ink-secondary">{t("kpi.reviewQueue")}</dt>
              <dd className="mt-1 text-lg leading-5 font-semibold tabular-nums sm:text-xl text-ink">
                {newCount + flaggedCount}
              </dd>
              <dd className="mt-0.5 text-xs text-ink-secondary max-sm:sr-only">
                {t("kpi.reviewBreakdown", {
                  verified: verifiedCount,
                  flagged: flaggedCount,
                })}
              </dd>
            </div>
          </dl>
        }
        listSlot={
          <>
            <VisitsFilterForm
              key={baseQuery}
              basePath={basePath}
              filters={filters}
              cityOptions={cityOptions}
              mallOptions={mallOptions}
              agentOptions={agentOptions}
              brandOptions={brandOptions}
              providerOptions={providerOptions}
              excludeProviderOptions={excludeProviderOptions}
              gpsOptions={gpsOptions}
              reviewOptions={reviewOptions}
              labels={{
                search: t("filters.search"),
                searchPlaceholder: t("filters.searchPlaceholder"),
                city: t("filters.city"),
                mall: t("filters.mall"),
                agent: t("filters.agent"),
                brand: t("filters.brand"),
                provider: t("filters.provider"),
                noProvider: t("filters.noProvider"),
                gps: t("filters.gps"),
                review: t("filters.review"),
                reset: t("filters.reset"),
                toggleFilters: t("filters.toggleFilters"),
                toggleFiltersCount: t("filters.toggleFiltersCount", { count: activeDropdownCount }),
                conflictWarning: incompatibleView
                  ? t("quick.conflict")
                  : hasConflictingProvider
                    ? t("filters.conflictWarning")
                    : undefined,
              }}
            />
            {unvisitedOutlets.length > 0 ? (
              <details className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg">
                <summary className="min-h-12 cursor-pointer px-4 py-3 text-sm font-medium text-ink">
                  {t("remaining", { count: unvisitedOutlets.length })}
                </summary>
                <ul className="grid max-h-72 overflow-y-auto sm:grid-cols-2 lg:grid-cols-1">
                  {unvisitedOutlets.map((outlet) => (
                    <li key={outlet.outletId} className="border-t border-hairline">
                      <a
                        className="flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-fill"
                        href={`https://www.google.com/maps/dir/?api=1&destination=${outlet.lat},${outlet.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span className="min-w-0 wrap-anywhere font-medium text-ink">
                          {outlet.label}
                          <span className="block text-xs font-normal text-ink-secondary">
                            {outlet.subtitle}
                          </span>
                        </span>
                        <span className="shrink-0 text-accent">{t("directions")} ↗</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
            {listSlot}
          </>
        }
        mapSlot={mapSlot}
      />
      {selectedVisit ? (
        <VisitDetailDrawer
          detail={selectedVisit}
          locale={locale}
          basePath={basePath}
          baseQuery={baseQuery}
          closeHref={buildVisitsHref(locale, filters)}
          prevHref={prevVisit ? buildVisitsHref(locale, filters, prevVisit.id) : undefined}
          nextHref={nextVisit ? buildVisitsHref(locale, filters, nextVisit.id) : undefined}
        />
      ) : null}
    </AdminShell>
  );
}
