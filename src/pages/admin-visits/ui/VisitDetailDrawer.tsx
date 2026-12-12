import Link from "next/link";
import { useTranslations } from "next-intl";
import { localizedName } from "@/entities/geo";
import type { AdminVisitDetail } from "@/entities/visit";
import { ReviewStatusControl } from "@/features/review-visit";
import { formatMarketDateTime } from "@/shared/lib";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "@/shared/ui";
import { VisitDrawerShell } from "./VisitDrawerShell";

interface VisitDetailDrawerProps {
  detail: AdminVisitDetail;
  locale: string;
  basePath: string;
  baseQuery: string;
  closeHref: string;
  prevHref?: string;
  nextHref?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function buildGoogleMapsHref(lat: number | null, lng: number | null): string | null {
  if (lat === null || lng === null) return null;
  const safeLat = Number(lat);
  const safeLng = Number(lng);
  if (
    !Number.isFinite(safeLat) ||
    !Number.isFinite(safeLng) ||
    safeLat < -90 ||
    safeLat > 90 ||
    safeLng < -180 ||
    safeLng > 180
  ) {
    return null;
  }
  return `https://www.google.com/maps/search/?api=1&query=${safeLat},${safeLng}`;
}

function buildMediaHref(id: string): string | null {
  return UUID_RE.test(id) ? `/api/media/${id}` : null;
}

function buildDrawerVisitHref(basePath: string, baseQuery: string, visitId: string): string | null {
  if (!UUID_RE.test(visitId)) return null;
  const params = new URLSearchParams(baseQuery);
  params.set("visit", visitId);
  return `${basePath}?${params.toString()}`;
}

function parseExternalHttpUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function VisitDetailDrawer({
  detail,
  locale,
  basePath,
  baseQuery,
  closeHref,
  prevHref,
  nextHref,
}: VisitDetailDrawerProps) {
  const t = useTranslations("admin.visits");
  const tVisit = useTranslations("visit.step2");

  const previous = detail.outletVisits.find((item) => item.createdAt < detail.createdAt);
  const delta = new Intl.NumberFormat(locale, { signDisplay: "exceptZero" });
  const sharePercent =
    detail.salesTotal > 0 ? Math.round((detail.salesInstallment / detail.salesTotal) * 100) : null;
  const outletMapsHref = buildGoogleMapsHref(detail.lat, detail.lng);
  const agentMapsHref = buildGoogleMapsHref(detail.agentLat, detail.agentLng);
  const audioSrc = detail.audio ? buildMediaHref(detail.audio.id) : null;
  const safeAudioLink = parseExternalHttpUrl(detail.audioLink);

  const locationMeta = [
    detail.mallName,
    [detail.floor, detail.unitNo].filter(Boolean).join(" · ") || null,
    localizedName(detail.cityName, locale),
  ]
    .filter(Boolean)
    .join(" · ");

  const gpsText = () => {
    if (detail.outletLocationSource === "agent_gps") return t("drawer.gpsNewOutletPinned");
    if (detail.gpsStatus === "near") return t("gps.near");
    if (detail.gpsStatus === "far") {
      return detail.distanceM !== null
        ? t("gps.farDistance", { meters: detail.distanceM })
        : t("gps.far");
    }
    if (detail.gpsStatus === "weak") return t("gps.weak");
    return t("gps.none");
  };

  return (
    <VisitDrawerShell visitId={detail.id} closeHref={closeHref} ariaLabelledBy="visit-drawer-title">
      <header className="flex shrink-0 items-start justify-between gap-2 border-b border-hairline bg-bg px-5 pt-4 pb-3">
        <div className="min-w-0 flex-1">
          <h2
            id="visit-drawer-title"
            className="text-[20px] leading-7 font-semibold tracking-[-0.01em] text-ink"
          >
            {detail.outletName}
          </h2>
          {locationMeta ? (
            <p className="mt-0.5 text-sm text-ink-secondary">{locationMeta}</p>
          ) : null}
          {detail.address ? (
            <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary">{detail.address}</p>
          ) : null}
          {outletMapsHref ? (
            <a
              href={outletMapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-0.5 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
              <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
              {t("drawer.openInMaps")}
            </a>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {prevHref ? (
            <Link
              href={prevHref}
              scroll={false}
              aria-label={t("drawer.prevVisit")}
              className="inline-flex size-11 items-center justify-center rounded-full text-ink-secondary hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </Link>
          ) : null}
          {nextHref ? (
            <Link
              href={nextHref}
              scroll={false}
              aria-label={t("drawer.nextVisit")}
              className="inline-flex size-11 items-center justify-center rounded-full text-ink-secondary hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </Link>
          ) : null}
          <Link
            href={closeHref}
            scroll={false}
            data-drawer-close="true"
            aria-label={t("drawer.close")}
            className="inline-flex size-11 items-center justify-center rounded-full text-ink-secondary hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
          >
            <X className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div data-drawer-body="true" className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-4">
        {previous ? (
          <Link
            scroll={false}
            href={buildDrawerVisitHref(basePath, baseQuery, previous.id) ?? closeHref}
            className="rounded-xl border border-hairline p-3 text-sm hover:bg-fill"
          >
            <span className="block font-medium text-accent">
              {t("drawer.compare", {
                date: formatMarketDateTime(previous.createdAt, locale, detail.countryTimezone),
              })}{" "}
              →
            </span>
            <span className="mt-1 block text-ink">
              {t("drawer.change", {
                total: delta.format(detail.salesTotal - previous.salesTotal),
                installment: delta.format(detail.salesInstallment - previous.salesInstallment),
              })}
            </span>
          </Link>
        ) : null}
        <div className="flex flex-col gap-2.5">
          <h3 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("drawer.salesHeading")}
          </h3>
          <dl className="grid grid-cols-2 gap-3 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg-grouped p-3.5">
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.salesTotal")}</dt>
              <dd className="mt-0.5 text-base font-semibold text-ink">
                {detail.salesTotal} {tVisit("pcsUnit")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.salesInstallment")}</dt>
              <dd className="mt-0.5 text-base font-semibold text-ink">
                {detail.salesInstallment} {tVisit("pcsUnit")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.salesShare")}</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink">
                {sharePercent !== null ? `${sharePercent}%` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.salesSource")}</dt>
              <dd className="mt-0.5 text-sm font-medium text-ink">
                {tVisit(`source.${detail.salesSource}`)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col gap-2.5">
          <h3 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("drawer.brandsHeading")}
          </h3>
          <dl className="flex flex-col gap-2.5 text-sm">
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.brands")}</dt>
              <dd className="mt-0.5 text-ink">
                {detail.brandNames.length > 0 ? detail.brandNames.join(", ") : t("drawer.none")}
              </dd>
            </div>
            {detail.customBrandsText ? (
              <div>
                <dt className="text-xs text-ink-secondary">{t("drawer.customBrands")}</dt>
                <dd className="mt-0.5 text-ink">{detail.customBrandsText}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.multibrand")}</dt>
              <dd className="mt-0.5 text-ink">
                {detail.isMultibrand ? t("drawer.yes") : t("drawer.no")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.providers")}</dt>
              <dd className="mt-0.5 text-ink">
                {detail.providers.length > 0
                  ? detail.providers.map((item) => item.name).join(", ")
                  : detail.installmentStatus === "no"
                    ? t("drawer.noInstallments")
                    : t("drawer.notSpecified")}
              </dd>
            </div>
            {detail.customProvidersText ? (
              <div>
                <dt className="text-xs text-ink-secondary">{t("drawer.customProviders")}</dt>
                <dd className="mt-0.5 text-ink">{detail.customProvidersText}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        {detail.photos.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            <h3 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
              {t("drawer.photosHeading")}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {detail.photos.map((photo, index) => {
                const href = buildMediaHref(photo.id);
                if (!href) return null;
                return (
                  <a
                    key={photo.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t("drawer.openPhoto", { index: index + 1 })}
                    className="block min-h-[44px] min-w-[44px] overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-fill focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {/* biome-ignore lint/performance/noImgElement: authenticated API route serves original store photos */}
                    <img
                      src={href}
                      loading="lazy"
                      alt={t("drawer.photoAlt", { index: index + 1 })}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </a>
                );
              })}
            </div>
          </div>
        ) : null}

        {audioSrc || detail.audioLink ? (
          <div className="flex flex-col gap-2.5">
            <h3 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
              {t("drawer.audioHeading")}
            </h3>
            {audioSrc ? (
              <div className="flex flex-col gap-2 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg-grouped p-3">
                {/* biome-ignore lint/a11y/useMediaCaption: field voice note recorded by agent */}
                <audio controls preload="metadata" src={audioSrc} className="w-full" />
                <p className="text-xs text-ink-secondary">
                  {detail.audio?.consentLogged
                    ? t("drawer.audioConsentYes")
                    : t("drawer.audioConsentNo")}
                  {detail.audio?.durationSec !== null && detail.audio?.durationSec !== undefined
                    ? ` · ${t("drawer.audioDuration", { seconds: Math.round(detail.audio.durationSec) })}`
                    : ""}
                </p>
              </div>
            ) : null}
            {detail.audioLink ? (
              <div className="text-sm">
                <p className="text-xs text-ink-secondary">{t("drawer.audioExternalLink")}</p>
                {safeAudioLink ? (
                  <a
                    href={safeAudioLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-accent hover:underline"
                  >
                    <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t("drawer.openExternalRecording")}</span>
                  </a>
                ) : (
                  <p className="mt-1 break-all text-ink">{detail.audioLink}</p>
                )}
                {!audioSrc ? (
                  <p className="text-xs text-ink-secondary">
                    {detail.audioConsent ? t("drawer.audioConsentYes") : t("drawer.audioConsentNo")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-2.5">
          <h3 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("drawer.gpsHeading")}
          </h3>
          <dl className="flex flex-col gap-2 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-ink-secondary">{t("drawer.gpsStatus")}</dt>
              <dd className="text-right font-medium text-ink">{gpsText()}</dd>
            </div>
            {detail.distanceM !== null && detail.outletLocationSource !== "agent_gps" ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs text-ink-secondary">{t("drawer.gpsDistance")}</dt>
                <dd className="text-ink">
                  {t("drawer.metersValue", { meters: detail.distanceM })}
                </dd>
              </div>
            ) : null}
            {detail.agentAccuracyM !== null ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs text-ink-secondary">{t("drawer.gpsAccuracy")}</dt>
                <dd className="text-ink">
                  {t("drawer.metersValue", { meters: Math.round(detail.agentAccuracyM) })}
                </dd>
              </div>
            ) : null}
            {detail.gpsCapturedAt ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs text-ink-secondary">{t("drawer.gpsCapturedAt")}</dt>
                <dd className="text-ink">
                  {formatMarketDateTime(detail.gpsCapturedAt, locale, detail.countryTimezone, {
                    includeYear: true,
                  })}
                </dd>
              </div>
            ) : null}
            {detail.agentLat !== null && detail.agentLng !== null ? (
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-ink-secondary">{t("drawer.gpsAgentLocation")}</dt>
                <dd className="text-ink">
                  <span>
                    {detail.agentLat.toFixed(6)}, {detail.agentLng.toFixed(6)}
                  </span>
                  {agentMapsHref ? (
                    <a
                      href={agentMapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-3 inline-flex min-h-[44px] items-center gap-1 text-accent hover:underline"
                    >
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
                      {t("drawer.openInMaps")}
                    </a>
                  ) : null}
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        {detail.notes ? (
          <div className="flex flex-col gap-1.5">
            <h3 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
              {t("drawer.notesHeading")}
            </h3>
            <p className="whitespace-pre-wrap text-sm leading-5 text-ink">{detail.notes}</p>
          </div>
        ) : null}

        <div className="flex flex-col gap-2 border-t border-hairline pt-4">
          <h3 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("drawer.metaHeading")}
          </h3>
          <dl className="flex flex-col gap-1.5 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-ink-secondary">{t("drawer.agent")}</dt>
              <dd className="text-ink">
                {detail.agentName}
                {detail.agentUsername ? ` (@${detail.agentUsername})` : ""}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-ink-secondary">{t("drawer.submittedAt")}</dt>
              <dd className="text-ink">
                {formatMarketDateTime(detail.createdAt, locale, detail.countryTimezone, {
                  includeYear: true,
                })}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-ink-secondary">{t("drawer.recordedAt")}</dt>
              <dd className="text-ink">
                {formatMarketDateTime(detail.clientCreatedAt, locale, detail.countryTimezone, {
                  includeYear: true,
                })}
              </dd>
            </div>
          </dl>
          {detail.outletVisits.length > 1 ? (
            <details>
              <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium text-ink">
                {t("drawer.outletVisitsHeading", { count: detail.outletVisits.length })}
              </summary>
              <ul className="divide-y divide-hairline overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-bg">
                {detail.outletVisits.map((item) => {
                  const href = buildDrawerVisitHref(basePath, baseQuery, item.id);
                  if (!href) return null;
                  const active = item.id === detail.id;
                  return (
                    <li key={item.id}>
                      <Link
                        href={href}
                        scroll={false}
                        aria-current={active ? "true" : undefined}
                        className={`flex min-h-[44px] items-center justify-between gap-2 px-3 py-2 text-xs transition-colors ${
                          active
                            ? "bg-accent-soft font-semibold text-accent"
                            : "text-ink hover:bg-fill"
                        }`}
                      >
                        <span className="truncate">
                          {formatMarketDateTime(item.createdAt, locale, detail.countryTimezone)} ·{" "}
                          {item.agentName}
                        </span>
                        <span className="shrink-0">
                          {item.salesTotal}/{item.salesInstallment} ·{" "}
                          {t(`review.${item.reviewStatus}`)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </details>
          ) : null}
        </div>
      </div>

      <footer className="flex shrink-0 flex-col gap-2 border-t border-hairline bg-bg px-5 pt-3 pb-4">
        <h3 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
          {t("drawer.reviewHeading")}
        </h3>
        <ReviewStatusControl
          key={detail.id}
          visitId={detail.id}
          currentStatus={detail.reviewStatus}
        />
      </footer>
    </VisitDrawerShell>
  );
}
