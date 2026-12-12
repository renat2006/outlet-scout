import { useTranslations } from "next-intl";
import { localizedName } from "@/entities/geo";
import type { AdminVisitDetail } from "@/entities/visit";
import { formatMarketDateTime } from "@/shared/lib";
import { ButtonLink, ChevronLeft, ExternalLink } from "@/shared/ui";

interface VisitDetailPageProps {
  detail: AdminVisitDetail;
  locale: string;
  isAdmin: boolean;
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

export function VisitDetailPage({ detail, locale, isAdmin }: VisitDetailPageProps) {
  const t = useTranslations("admin.visits");
  const tVisit = useTranslations("visit");
  const tStep2 = useTranslations("visit.step2");

  const sharePercent =
    detail.salesTotal > 0 ? Math.round((detail.salesInstallment / detail.salesTotal) * 100) : null;
  const outletMapsHref = buildGoogleMapsHref(detail.lat, detail.lng);
  const audioSrc = detail.audio ? buildMediaHref(detail.audio.id) : null;
  const safeAudioLink = parseExternalHttpUrl(detail.audioLink);
  const safeAdminHref = UUID_RE.test(detail.id)
    ? `/${locale}/admin/visits?visit=${detail.id}`
    : null;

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
    <div className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col gap-5 px-5 pt-5 pb-10">
      <header className="flex items-center justify-between gap-2">
        <ButtonLink
          href={`/${locale}/app`}
          variant="ghost"
          size="desktop"
          icon={<ChevronLeft className="size-4 shrink-0" aria-hidden="true" />}
          className="-ml-3 px-3 text-ink"
        >
          {tVisit("homeLink")}
        </ButtonLink>
        {isAdmin && safeAdminHref ? (
          <ButtonLink href={safeAdminHref} variant="secondary" size="desktop">
            {tVisit("detail.openInAdmin")}
          </ButtonLink>
        ) : null}
      </header>

      <main className="flex flex-col gap-5">
        <section className="flex flex-col gap-2 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.02em] text-ink">
              {detail.outletName}
            </h1>
            <span className="shrink-0 text-xs font-semibold text-ink-secondary">
              {t(`review.${detail.reviewStatus}`)}
            </span>
          </div>
          {locationMeta ? <p className="text-sm text-ink-secondary">{locationMeta}</p> : null}
          {detail.address ? (
            <p className="text-[13px] leading-[18px] text-ink-secondary">{detail.address}</p>
          ) : null}
          {outletMapsHref ? (
            <a
              href={outletMapsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-accent hover:underline"
            >
              <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
              {t("drawer.openInMaps")}
            </a>
          ) : null}
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("drawer.salesHeading")}
          </h2>
          <dl className="grid grid-cols-2 gap-3 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.salesTotal")}</dt>
              <dd className="mt-0.5 text-base font-semibold text-ink">
                {detail.salesTotal} {tStep2("pcsUnit")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-secondary">{t("drawer.salesInstallment")}</dt>
              <dd className="mt-0.5 text-base font-semibold text-ink">
                {detail.salesInstallment} {tStep2("pcsUnit")}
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
                {tStep2(`source.${detail.salesSource}`)}
              </dd>
            </div>
          </dl>
        </section>

        <section className="flex flex-col gap-2.5">
          <h2 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("drawer.brandsHeading")}
          </h2>
          <dl className="flex flex-col gap-2.5 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4 text-sm">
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
        </section>

        {detail.photos.length > 0 ? (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
              {t("drawer.photosHeading")}
            </h2>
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
                    className="block min-h-[44px] min-w-[44px] overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-fill"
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
          </section>
        ) : null}

        {audioSrc || detail.audioLink ? (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
              {t("drawer.audioHeading")}
            </h2>
            <div className="flex flex-col gap-2 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
              {audioSrc ? (
                <>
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
                </>
              ) : null}
              {safeAudioLink ? (
                <>
                  <a
                    href={safeAudioLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                  >
                    <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                    <span>{tVisit("detail.openExternalRecording")}</span>
                  </a>
                  {!audioSrc ? (
                    <p className="text-xs text-ink-secondary">
                      {detail.audioConsent
                        ? t("drawer.audioConsentYes")
                        : t("drawer.audioConsentNo")}
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>
          </section>
        ) : null}

        {detail.notes ? (
          <section className="flex flex-col gap-1.5">
            <h2 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
              {t("drawer.notesHeading")}
            </h2>
            <p className="rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4 whitespace-pre-wrap text-sm leading-5 text-ink">
              {detail.notes}
            </p>
          </section>
        ) : null}

        <section className="flex flex-col gap-2.5">
          <h2 className="text-[13px] leading-[18px] font-semibold text-ink-secondary">
            {t("drawer.gpsHeading")}
          </h2>
          <dl className="flex flex-col gap-2 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-ink-secondary">{t("drawer.gpsStatus")}</dt>
              <dd className="font-medium text-ink">{gpsText()}</dd>
            </div>
            {detail.distanceM !== null && detail.outletLocationSource !== "agent_gps" ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-xs text-ink-secondary">{t("drawer.gpsDistance")}</dt>
                <dd className="text-ink">
                  {t("drawer.metersValue", { meters: detail.distanceM })}
                </dd>
              </div>
            ) : null}
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-xs text-ink-secondary">{t("drawer.submittedAt")}</dt>
              <dd className="text-ink">
                {formatMarketDateTime(detail.createdAt, locale, detail.countryTimezone, {
                  includeYear: true,
                })}
              </dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}
