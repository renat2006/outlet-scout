"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import type { BrandOption, ProviderCategory, ProviderOption } from "@/entities/geo";
import type { InstallmentAvailability } from "@/entities/visit";
import { Chip, NumberField, Segmented, Switch, TextField } from "@/shared/ui";

export type SalesSource = "pos" | "owner" | "staff" | "estimate";
type SalesPeriodMode = "month" | "day";

const MAX_MONTHLY_SALES = 100_000;
const MAX_DAILY_SALES = 3_333;
const NON_NEGATIVE_INT_RE = /^\d+$/;
const QUICK_SHARE_PERCENTS = [0, 25, 33, 50] as const;

export function parseSalesInteger(raw: string, max = MAX_MONTHLY_SALES): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !NON_NEGATIVE_INT_RE.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < 0 || num > max) return null;
  return num;
}

interface SalesStepProps {
  brands: BrandOption[];
  providers: ProviderOption[];
  selectedBrandSlugs: string[];
  onToggleBrand: (slug: string) => void;
  customBrandsText: string;
  onCustomBrandsChange: (value: string) => void;
  isMultibrand: boolean;
  multibrandLocked: boolean;
  onMultibrandChange: (checked: boolean) => void;
  salesTotal: string;
  onSalesTotalChange: (value: string) => void;
  salesInstallment: string;
  onSalesInstallmentChange: (value: string) => void;
  installmentMode: InstallmentAvailability;
  onInstallmentModeChange: (mode: InstallmentAvailability) => void;
  salesSource: SalesSource;
  onSalesSourceChange: (value: SalesSource) => void;
  selectedProviderSlugs: string[];
  onToggleProvider: (slug: string) => void;
  customProvidersText: string;
  onCustomProvidersChange: (value: string) => void;
}

const PROVIDER_ORDER: readonly ProviderCategory[] = [
  "bnpl",
  "multifinance",
  "oem",
  "bank_card",
  "other",
];

export function SalesStep({
  brands,
  providers,
  selectedBrandSlugs,
  onToggleBrand,
  customBrandsText,
  onCustomBrandsChange,
  isMultibrand,
  multibrandLocked,
  onMultibrandChange,
  salesTotal,
  onSalesTotalChange,
  salesInstallment,
  onSalesInstallmentChange,
  installmentMode,
  onInstallmentModeChange,
  salesSource,
  onSalesSourceChange,
  selectedProviderSlugs,
  onToggleProvider,
  customProvidersText,
  onCustomProvidersChange,
}: SalesStepProps) {
  const t = useTranslations("visit");
  const [periodMode, setPeriodMode] = useState<SalesPeriodMode>("month");
  const [dailyRaw, setDailyRaw] = useState("");

  const parsedTotal = parseSalesInteger(salesTotal);
  const parsedInstallment = parseSalesInteger(salesInstallment);
  const parsedDaily = parseSalesInteger(dailyRaw, MAX_DAILY_SALES);

  const totalFormatInvalid = salesTotal.trim() !== "" && parsedTotal === null;
  const dailyFormatInvalid = dailyRaw.trim() !== "" && parsedDaily === null;
  const installmentFormatInvalid = salesInstallment.trim() !== "" && parsedInstallment === null;
  const installmentExceedsTotal =
    parsedTotal !== null && parsedInstallment !== null && parsedInstallment > parsedTotal;

  const sharePercent =
    parsedTotal !== null &&
    parsedInstallment !== null &&
    parsedTotal > 0 &&
    parsedInstallment <= parsedTotal
      ? Math.round((parsedInstallment / parsedTotal) * 100)
      : null;

  const zeroSales = parsedTotal === 0 && parsedInstallment === 0;

  const groupedProviders = useMemo(() => {
    const map = new Map<ProviderCategory, ProviderOption[]>();
    for (const provider of providers) {
      const list = map.get(provider.type) ?? [];
      list.push(provider);
      map.set(provider.type, list);
    }
    return PROVIDER_ORDER.map((category) => ({
      category,
      items: map.get(category) ?? [],
    })).filter((group) => group.items.length > 0);
  }, [providers]);

  const periodOptions = useMemo(
    () =>
      [
        { value: "month", label: t("step2.periodMonth") },
        { value: "day", label: t("step2.periodDay") },
      ] as const,
    [t],
  );

  const installmentAvailabilityOptions = useMemo(
    () =>
      [
        { value: "yes", label: t("step2.installmentAvailability.yes") },
        { value: "no", label: t("step2.installmentAvailability.no") },
        { value: "unknown", label: t("step2.installmentAvailability.unknown") },
      ] as const,
    [t],
  );

  const salesSourceOptions = useMemo(
    () =>
      [
        { value: "pos", label: t("step2.source.pos") },
        { value: "owner", label: t("step2.source.owner") },
        { value: "staff", label: t("step2.source.staff") },
        { value: "estimate", label: t("step2.source.estimate") },
      ] as const,
    [t],
  );

  const handlePeriodChange = (nextMode: SalesPeriodMode) => {
    setPeriodMode(nextMode);
    if (nextMode === "day") {
      if (parsedTotal !== null && parsedTotal > 0) {
        setDailyRaw(String(Math.max(1, Math.round(parsedTotal / 30))));
      } else if (parsedTotal === 0) {
        setDailyRaw("0");
      }
    }
  };

  const handleDailyInputChange = (value: string) => {
    setDailyRaw(value);
    const trimmed = value.trim();
    if (!trimmed) {
      onSalesTotalChange("");
      return;
    }
    const daily = parseSalesInteger(trimmed, MAX_DAILY_SALES);
    if (daily === null) {
      onSalesTotalChange(trimmed);
      return;
    }
    onSalesTotalChange(String(daily * 30));
  };

  const applyQuickShare = (percent: number) => {
    if (parsedTotal === null) return;
    const computed = Math.round((parsedTotal * percent) / 100);
    onSalesInstallmentChange(String(computed));
    if (percent > 0 && installmentMode === "no") {
      onInstallmentModeChange("yes");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-[15px] leading-5 font-semibold text-ink">{t("step2.brandsHeading")}</h2>
        <div className="flex flex-wrap gap-2">
          {brands.map((brand) => (
            <Chip
              key={brand.slug}
              label={brand.name}
              checked={selectedBrandSlugs.includes(brand.slug)}
              onChange={() => onToggleBrand(brand.slug)}
            />
          ))}
        </div>
        <TextField
          label={t("step2.otherBrandLabel")}
          value={customBrandsText}
          onChange={(event) => onCustomBrandsChange(event.target.value)}
          placeholder={t("step2.otherBrandPlaceholder")}
        />
        <Switch
          label={t("step2.multibrandLabel")}
          description={multibrandLocked ? t("step2.multibrandLockedHint") : undefined}
          checked={multibrandLocked ? true : isMultibrand}
          disabled={multibrandLocked}
          onChange={(event) => onMultibrandChange(event.target.checked)}
        />
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h2 className="text-[15px] leading-5 font-semibold text-ink">
            {t("step2.salesHeading")}
          </h2>
          <Segmented
            legend={t("step2.salesPeriodLegend")}
            options={periodOptions}
            value={periodMode}
            onChange={handlePeriodChange}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {periodMode === "month" ? (
            <NumberField
              label={t("step2.salesTotalLabel")}
              unit={t("step2.pcsUnit")}
              value={salesTotal}
              maxLength={8}
              onChange={(event) => onSalesTotalChange(event.target.value)}
              placeholder="120"
              helperText={
                parsedTotal !== null && parsedTotal > 0
                  ? t("step2.dailyEquivalentHint", {
                      perDay: Math.max(1, Math.round(parsedTotal / 30)),
                    })
                  : undefined
              }
              error={totalFormatInvalid ? t("step2.invalidInteger") : undefined}
              required
            />
          ) : (
            <NumberField
              label={t("step2.salesDailyLabel")}
              unit={t("step2.pcsPerDayUnit")}
              value={dailyRaw}
              maxLength={6}
              onChange={(event) => handleDailyInputChange(event.target.value)}
              placeholder="5"
              helperText={
                parsedDaily !== null && parsedTotal !== null
                  ? t("step2.dailyToMonthlyHint", {
                      perDay: parsedDaily,
                      perMonth: parsedTotal,
                    })
                  : undefined
              }
              error={
                dailyFormatInvalid || totalFormatInvalid
                  ? t("step2.invalidDailyInteger")
                  : undefined
              }
              required
            />
          )}

          <NumberField
            label={t("step2.salesInstallmentLabel")}
            unit={t("step2.pcsUnit")}
            value={salesInstallment}
            maxLength={8}
            disabled={installmentMode === "no"}
            onChange={(event) => onSalesInstallmentChange(event.target.value)}
            placeholder="50"
            error={
              installmentFormatInvalid
                ? t("step2.invalidInteger")
                : installmentExceedsTotal
                  ? t("step2.installmentExceedsTotal")
                  : undefined
            }
            required
          />
        </div>

        {parsedTotal !== null && parsedTotal > 0 && installmentMode !== "no" ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-ink-secondary">
              {t("step2.quickShareLabel")}
            </span>
            {QUICK_SHARE_PERCENTS.map((pct) => {
              const targetVal = Math.round((parsedTotal * pct) / 100);
              const active = parsedInstallment === targetVal;
              return (
                <button
                  key={pct}
                  type="button"
                  onClick={() => applyQuickShare(pct)}
                  className={`inline-flex min-h-[44px] min-w-[54px] cursor-pointer items-center justify-center rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    active
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-hairline bg-bg text-ink hover:bg-fill"
                  }`}
                >
                  {pct}%
                </button>
              );
            })}
          </div>
        ) : null}

        {sharePercent !== null ? (
          <p className="text-sm font-medium text-ink-secondary">
            {t("step2.installmentShare", { percent: sharePercent })}
          </p>
        ) : zeroSales ? (
          <p className="text-sm font-medium text-ink-secondary">{t("step2.zeroSalesNote")}</p>
        ) : null}

        <Segmented
          legend={t("step2.sourceLabel")}
          options={salesSourceOptions}
          value={salesSource}
          onChange={onSalesSourceChange}
        />
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h2 className="text-[15px] leading-5 font-semibold text-ink">
            {t("step2.providersHeading")}
          </h2>
          <Segmented
            legend={t("step2.installmentAvailabilityLegend")}
            options={installmentAvailabilityOptions}
            value={installmentMode}
            onChange={onInstallmentModeChange}
          />
        </div>

        {installmentMode === "no" ? (
          <p className="rounded-[var(--radius-mobile-input)] border border-hairline bg-bg-grouped px-3.5 py-2.5 text-[13px] leading-[18px] text-ink-secondary">
            {t("step2.cashOnlyHint")}
          </p>
        ) : (
          <>
            {groupedProviders.length > 0 ? (
              groupedProviders.map((group) => (
                <div key={group.category} className="flex flex-col gap-2">
                  <h3 className="text-[13px] leading-[18px] font-medium text-ink-secondary">
                    {t(`step2.providerGroups.${group.category}`)}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((provider) => (
                      <Chip
                        key={provider.slug}
                        label={provider.name}
                        checked={selectedProviderSlugs.includes(provider.slug)}
                        onChange={() => onToggleProvider(provider.slug)}
                      />
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[13px] leading-[18px] text-ink-secondary">
                {t("step2.noCatalogProvidersHint")}
              </p>
            )}
            <TextField
              label={t("step2.otherProviderLabel")}
              value={customProvidersText}
              onChange={(event) => onCustomProvidersChange(event.target.value)}
              placeholder={t("step2.otherProviderPlaceholder")}
            />
          </>
        )}
      </section>
    </div>
  );
}
