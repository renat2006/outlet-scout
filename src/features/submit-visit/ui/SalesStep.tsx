"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import type { BrandOption, ProviderCategory, ProviderOption } from "@/entities/geo";
import { Chip, NumberField, Segmented, Switch, TextField } from "@/shared/ui";

export type SalesSource = "pos" | "owner" | "staff" | "estimate";

const MAX_MONTHLY_SALES = 100_000;
const NON_NEGATIVE_INT_RE = /^\d+$/;

export function parseSalesInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !NON_NEGATIVE_INT_RE.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < 0 || num > MAX_MONTHLY_SALES) return null;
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
  salesSource,
  onSalesSourceChange,
  selectedProviderSlugs,
  onToggleProvider,
  customProvidersText,
  onCustomProvidersChange,
}: SalesStepProps) {
  const t = useTranslations("visit");

  const parsedTotal = parseSalesInteger(salesTotal);
  const parsedInstallment = parseSalesInteger(salesInstallment);

  const totalFormatInvalid = salesTotal.trim() !== "" && parsedTotal === null;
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
        <h2 className="text-[15px] leading-5 font-semibold text-ink">{t("step2.salesHeading")}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NumberField
            label={t("step2.salesTotalLabel")}
            unit={t("step2.pcsUnit")}
            value={salesTotal}
            maxLength={8}
            onChange={(event) => onSalesTotalChange(event.target.value)}
            placeholder="120"
            error={totalFormatInvalid ? t("step2.invalidInteger") : undefined}
            required
          />
          <NumberField
            label={t("step2.salesInstallmentLabel")}
            unit={t("step2.pcsUnit")}
            value={salesInstallment}
            maxLength={8}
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
        <h2 className="text-[15px] leading-5 font-semibold text-ink">
          {t("step2.providersHeading")}
        </h2>
        {groupedProviders.map((group) => (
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
        ))}
        <TextField
          label={t("step2.otherProviderLabel")}
          value={customProvidersText}
          onChange={(event) => onCustomProvidersChange(event.target.value)}
          placeholder={t("step2.otherProviderPlaceholder")}
        />
      </section>
    </div>
  );
}
