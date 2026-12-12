import Link from "next/link";
import { useTranslations } from "next-intl";
import { localizedName } from "@/entities/geo";
import type { SessionUser } from "@/entities/session";
import type {
  AdminFilterOptions,
  AdminVisitDetail,
  AdminVisitFilters,
  AdminVisitListItem,
} from "@/entities/visit";
import { Button, ButtonLink, Select, TextField } from "@/shared/ui";
import { AdminShell } from "@/widgets/admin-shell";
import { VisitsMap } from "@/widgets/visits-map";
import { VisitDetailDrawer } from "./VisitDetailDrawer";
import { VisitsSplitLayout } from "./VisitsSplitLayout";

interface AdminVisitsPageProps {
  user: SessionUser;
  locale: string;
  filters: AdminVisitFilters;
  filterOptions: AdminFilterOptions;
  visits: AdminVisitListItem[];
  selectedVisit: AdminVisitDetail | null;
}

function buildFilterQuery(filters: AdminVisitFilters): string {
  const params = new URLSearchParams();
  if (filters.city) params.set("city", filters.city);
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

function formatShortDate(iso: string, locale: string): string {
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

export function AdminVisitsPage({
  user,
  locale,
  filters,
  filterOptions,
  visits,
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

  const brandOptions = [
    allOption,
    ...filterOptions.brands.map((brand) => ({ value: brand.slug, label: brand.name })),
  ];

  const providerOptions = [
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
    if (visit.gpsStatus === "near") return t("gps.near");
    if (visit.gpsStatus === "far") {
      return visit.distanceM !== null
        ? t("gps.farDistance", { meters: visit.distanceM })
        : t("gps.far");
    }
    if (visit.gpsStatus === "weak") return t("gps.weak");
    return t("gps.none");
  };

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
    lat: visit.lat,
    lng: visit.lng,
    label: visit.outletName,
  }));

  const basePath = `/${locale}/admin/visits`;
  const baseQuery = buildFilterQuery(filters);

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
                : 0;
            const metaLine = [
              visit.mallName,
              localizedName(visit.cityName, locale),
              visit.agentName,
              formatShortDate(visit.createdAt, locale),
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
                    <span className="truncate text-[15px] leading-5 font-medium text-ink">
                      {visit.outletName}
                    </span>
                    <span className="shrink-0 text-xs text-ink-secondary">
                      {t(`review.${visit.reviewStatus}`)}
                    </span>
                  </div>
                  <p className="truncate text-[13px] leading-[18px] text-ink-secondary">
                    {metaLine}
                  </p>
                  <p className="text-[13px] leading-[18px] text-ink-secondary">
                    {t("salesSummary", {
                      total: visit.salesTotal,
                      installment: visit.salesInstallment,
                      unit: tUnit("pcsUnit"),
                      percent: sharePercent,
                    })}{" "}
                    · {gpsLabel(visit)} · {t("photoCount", { count: visit.photoCount })}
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
      selectedId={selectedVisit?.id}
      center={mapCenter}
      basePath={basePath}
      baseQuery={baseQuery}
    />
  );

  return (
    <AdminShell user={user} locale={locale} active="visits">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5">
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-[24px] leading-8 font-semibold tracking-[-0.02em] text-ink sm:text-[28px] sm:leading-9">
            {t("title")}
          </h1>
          <p className="text-sm text-ink-secondary">{t("count", { count: visits.length })}</p>
        </header>

        <form
          method="get"
          action={basePath}
          className="flex flex-col gap-3 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <TextField
              name="q"
              label={t("filters.search")}
              defaultValue={filters.q ?? ""}
              placeholder={t("filters.searchPlaceholder")}
            />
            <Select
              name="city"
              label={t("filters.city")}
              defaultValue={filters.city ?? ""}
              options={cityOptions}
            />
            <Select
              name="brand"
              label={t("filters.brand")}
              defaultValue={filters.brand ?? ""}
              options={brandOptions}
            />
            <Select
              name="provider"
              label={t("filters.provider")}
              defaultValue={filters.provider ?? ""}
              options={providerOptions}
            />
            <Select
              name="noProvider"
              label={t("filters.noProvider")}
              defaultValue={filters.noProvider ?? ""}
              options={providerOptions}
            />
            <Select
              name="gps"
              label={t("filters.gps")}
              defaultValue={filters.gps ?? ""}
              options={gpsOptions}
            />
            <Select
              name="review"
              label={t("filters.review")}
              defaultValue={filters.review ?? ""}
              options={reviewOptions}
            />
            <div className="flex items-end gap-2">
              <Button type="submit" variant="primary" size="desktop">
                {t("filters.apply")}
              </Button>
              <ButtonLink href={basePath} variant="secondary" size="desktop">
                {t("filters.reset")}
              </ButtonLink>
            </div>
          </div>
        </form>

        <VisitsSplitLayout listSlot={listSlot} mapSlot={mapSlot} />
      </div>

      {selectedVisit ? (
        <VisitDetailDrawer
          detail={selectedVisit}
          locale={locale}
          closeHref={buildVisitsHref(locale, filters)}
        />
      ) : null}
    </AdminShell>
  );
}
