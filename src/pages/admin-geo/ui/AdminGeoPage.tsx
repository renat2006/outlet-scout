import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  type CitySummary,
  type CountryProviderSummary,
  type CountrySummary,
  localizedName,
} from "@/entities/geo";
import type { SessionUser } from "@/entities/session";
import {
  ArchiveToggleButton,
  CityAutoDiscoverButton,
  CityEditorTrigger,
  CountryEditorTrigger,
  CountryProvidersManager,
} from "@/features/manage-geo";
import { AdminShell } from "@/widgets/admin-shell";

interface AdminGeoPageProps {
  user: SessionUser;
  locale: string;
  countries: CountrySummary[];
  selectedCountry: CountrySummary | null;
  cities: CitySummary[];
  providers: CountryProviderSummary[];
}

export function AdminGeoPage({
  user,
  locale,
  countries,
  selectedCountry,
  cities,
  providers,
}: AdminGeoPageProps) {
  const t = useTranslations("admin");
  const tStep2 = useTranslations("visit.step2");

  const countryStatus = (country: CountrySummary) => {
    if (country.archivedAt) return t("status.archived");
    return country.isActive ? t("status.active") : t("status.hidden");
  };

  const cityStatus = (city: CitySummary) => {
    if (city.archivedAt) return t("status.archived");
    return city.isActive ? t("status.visibleToAgents") : t("status.hiddenCity");
  };

  const providerCategoryOptions = [
    { value: "bnpl", label: tStep2("providerGroups.bnpl") },
    { value: "multifinance", label: tStep2("providerGroups.multifinance") },
    { value: "oem", label: tStep2("providerGroups.oem") },
    { value: "bank_card", label: tStep2("providerGroups.bank_card") },
    { value: "other", label: tStep2("providerGroups.other") },
  ] as const;

  return (
    <AdminShell user={user} locale={locale} active="geo">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.02em] text-ink">
            {t("geo.title")}
          </h1>
          <p className="text-[15px] leading-5 text-ink-secondary">{t("geo.subtitle")}</p>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold text-ink-secondary">
              {t("geo.countriesHeading")}
            </h2>
            <div className="divide-y divide-hairline overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-bg">
              {countries.length === 0 ? (
                <p className="p-4 text-sm text-ink-secondary">{t("geo.emptyCountries")}</p>
              ) : (
                countries.map((country) => {
                  const isSelected = selectedCountry?.id === country.id;
                  return (
                    <Link
                      key={country.id}
                      href={`/${locale}/admin/geo?country=${encodeURIComponent(country.isoCode)}`}
                      aria-current={isSelected ? "true" : undefined}
                      className={`flex min-h-[60px] items-center justify-between gap-3 px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
                        isSelected ? "bg-accent-soft" : "hover:bg-fill"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[15px] leading-5 font-medium text-ink">
                          {localizedName(country.nameI18n, locale)}
                        </p>
                        <p className="text-[13px] leading-[18px] text-ink-secondary">
                          {country.isoCode} · {countryStatus(country)}
                        </p>
                      </div>
                      <span className="shrink-0 text-[13px] text-ink-secondary">
                        {country.cityCount > country.activeCityCount
                          ? `${t("geo.cityCount", { count: country.activeCityCount })} / ${country.cityCount}`
                          : t("geo.cityCount", { count: country.activeCityCount })}
                      </span>
                    </Link>
                  );
                })
              )}
            </div>
            <CountryEditorTrigger mode="create" label={t("geo.addCountry")} />
          </section>

          <section className="flex min-w-0 flex-col gap-5">
            {selectedCountry ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-5">
                  <div className="min-w-0">
                    <h2 className="text-[22px] leading-7 font-semibold text-ink">
                      {localizedName(selectedCountry.nameI18n, locale)}
                    </h2>
                    <p className="mt-1 text-sm text-ink-secondary">
                      {selectedCountry.isoCode} · {selectedCountry.currency} ·{" "}
                      {selectedCountry.timezone} · {countryStatus(selectedCountry)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CountryEditorTrigger
                      mode="edit"
                      country={selectedCountry}
                      label={t("geo.editCountry")}
                    />
                    <ArchiveToggleButton
                      entity="country"
                      id={selectedCountry.id}
                      archived={Boolean(selectedCountry.archivedAt)}
                      archiveLabel={t("geo.archive")}
                      confirmLabel={t("geo.confirmArchive")}
                      cancelLabel={t("geo.cancel")}
                      restoreLabel={t("geo.restore")}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold text-ink-secondary">
                    {t("geo.citiesHeading")}
                  </h3>
                  <div className="overflow-hidden rounded-[var(--radius-desktop-card)] border border-hairline bg-bg">
                    {cities.length === 0 ? (
                      <p className="p-5 text-sm text-ink-secondary">{t("geo.emptyCities")}</p>
                    ) : (
                      <ul className="divide-y divide-hairline">
                        {cities.map((city) => (
                          <li
                            key={city.id}
                            className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[15px] leading-5 font-medium text-ink">
                                {localizedName(city.nameI18n, locale)}
                              </p>
                              <p className="text-[13px] leading-[18px] text-ink-secondary">
                                {city.slug} · {cityStatus(city)} ·{" "}
                                {t("geo.mallCount", { count: city.mallCount })} ·{" "}
                                {t("geo.outletCount", { count: city.outletCount })}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                              {!city.archivedAt ? (
                                <CityAutoDiscoverButton
                                  cityId={city.id}
                                  label={t("geo.discoverPlaces")}
                                />
                              ) : null}
                              <CityEditorTrigger
                                mode="edit"
                                countryId={selectedCountry.id}
                                countryIso={selectedCountry.isoCode}
                                city={city}
                                label={t("geo.edit")}
                              />
                              <ArchiveToggleButton
                                entity="city"
                                id={city.id}
                                archived={Boolean(city.archivedAt)}
                                archiveLabel={t("geo.archive")}
                                confirmLabel={t("geo.confirmArchive")}
                                cancelLabel={t("geo.cancel")}
                                restoreLabel={t("geo.restore")}
                              />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-1">
                    <CityEditorTrigger
                      mode="create"
                      countryId={selectedCountry.id}
                      countryIso={selectedCountry.isoCode}
                      defaultLat={selectedCountry.centerLat}
                      defaultLng={selectedCountry.centerLng}
                      label={t("geo.addCity")}
                    />
                  </div>
                </div>

                <CountryProvidersManager
                  countryId={selectedCountry.id}
                  isoCode={selectedCountry.isoCode}
                  providers={providers}
                  categoryOptions={providerCategoryOptions}
                  labels={{
                    heading: t("geo.providersHeading"),
                    empty: t("geo.emptyProviders"),
                    loadPresets: t("geo.loadPresetProviders"),
                    nameLabel: t("geo.providerNameLabel"),
                    namePlaceholder: t("geo.providerNamePlaceholder"),
                    categoryLabel: t("geo.providerCategoryLabel"),
                    addButton: t("geo.addProvider"),
                    activeTag: t("status.active"),
                    hiddenTag: t("status.hidden"),
                    actionFailed: t("errors.invalid"),
                  }}
                />
              </>
            ) : (
              <div className="rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-6 text-sm text-ink-secondary">
                {t("geo.emptyCountries")}
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
