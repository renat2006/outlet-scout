"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useMemo, useState } from "react";
import type { BrandOption, ProviderCategory, ProviderOption } from "@/entities/geo";
import { Button, Chip, NumberField, Plus, TextField } from "@/shared/ui";

const MAX_MONTHLY_SALES = 100_000;
const NON_NEGATIVE_INT_RE = /^\d+$/;
const QUICK_SHARE_PERCENTS = [25, 33, 50] as const;

export function parseSalesInteger(raw: string, max = MAX_MONTHLY_SALES): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !NON_NEGATIVE_INT_RE.test(trimmed)) return null;
  const num = Number(trimmed);
  if (!Number.isSafeInteger(num) || num < 0 || num > max) return null;
  return num;
}

interface SalesStepProps {
  countryId: string;
  brands: BrandOption[];
  providers: ProviderOption[];
  selectedBrandSlugs: string[];
  onToggleBrand: (slug: string) => void;
  onBrandCreated: (brand: BrandOption) => void;
  salesTotal: string;
  onSalesTotalChange: (value: string) => void;
  salesInstallment: string;
  onSalesInstallmentChange: (value: string) => void;
  noInstallments: boolean;
  onNoInstallmentsChange: (next: boolean) => void;
  selectedProviderSlugs: string[];
  onToggleProvider: (slug: string) => void;
  onProviderCreated: (provider: ProviderOption) => void;
}

const PROVIDER_ORDER: readonly ProviderCategory[] = [
  "bnpl",
  "multifinance",
  "oem",
  "bank_card",
  "other",
];

export function SalesStep({
  countryId,
  brands,
  providers,
  selectedBrandSlugs,
  onToggleBrand,
  onBrandCreated,
  salesTotal,
  onSalesTotalChange,
  salesInstallment,
  onSalesInstallmentChange,
  noInstallments,
  onNoInstallmentsChange,
  selectedProviderSlugs,
  onToggleProvider,
  onProviderCreated,
}: SalesStepProps) {
  const t = useTranslations("visit");
  const [addingBrand, setAddingBrand] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [brandBusy, setBrandBusy] = useState(false);

  const [addingProvider, setAddingProvider] = useState(false);
  const [newProviderName, setNewProviderName] = useState("");
  const [providerBusy, setProviderBusy] = useState(false);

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

  const handleCreateBrand = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newBrandName.trim();
    if (trimmed.length < 2 || brandBusy) return;
    setBrandBusy(true);
    try {
      const res = await fetch("/api/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "brand", name: trimmed }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        brand?: BrandOption;
      } | null;
      if (res.ok && data?.brand) {
        onBrandCreated(data.brand);
        setNewBrandName("");
        setAddingBrand(false);
      }
    } finally {
      setBrandBusy(false);
    }
  };

  const handleCreateProvider = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newProviderName.trim();
    if (trimmed.length < 2 || providerBusy || !countryId) return;
    setProviderBusy(true);
    try {
      const res = await fetch("/api/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "provider", countryId, name: trimmed }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        provider?: ProviderOption;
      } | null;
      if (res.ok && data?.provider) {
        onProviderCreated(data.provider);
        setNewProviderName("");
        setAddingProvider(false);
      }
    } finally {
      setProviderBusy(false);
    }
  };

  const applyQuickShare = (percent: number) => {
    if (parsedTotal === null) return;
    const computed = Math.round((parsedTotal * percent) / 100);
    onNoInstallmentsChange(false);
    onSalesInstallmentChange(String(computed));
  };

  const brandCount = selectedBrandSlugs.length;

  return (
    <>
      <section className="flex flex-col gap-3 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] leading-6 font-semibold text-ink">{t("brands.heading")}</h2>
          {brandCount > 0 ? (
            <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent">
              {brandCount >= 2
                ? t("brands.multibrandAuto", { count: brandCount })
                : t("brands.monobrandAuto")}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {brands.map((brand) => (
            <Chip
              key={brand.slug}
              label={brand.name}
              checked={selectedBrandSlugs.includes(brand.slug)}
              onChange={() => onToggleBrand(brand.slug)}
            />
          ))}
          {!addingBrand ? (
            <button
              type="button"
              onClick={() => setAddingBrand(true)}
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-hairline bg-bg-grouped px-3.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              <span>{t("brands.addChip")}</span>
            </button>
          ) : null}
        </div>

        {addingBrand ? (
          <form onSubmit={(e) => void handleCreateBrand(e)} className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <TextField
                label={t("brands.newBrandLabel")}
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                placeholder="Nothing, Meizu..."
                maxLength={60}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="desktop"
              loading={brandBusy}
              disabled={newBrandName.trim().length < 2}
            >
              {t("brands.saveChip")}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="desktop"
              onClick={() => {
                setAddingBrand(false);
                setNewBrandName("");
              }}
            >
              {t("brands.cancelChip")}
            </Button>
          </form>
        ) : null}
      </section>

      <section className="flex flex-col gap-4 rounded-[var(--radius-mobile-card)] border border-hairline bg-bg p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] leading-6 font-semibold text-ink">{t("sales.heading")}</h2>
          {sharePercent !== null ? (
            <span className="text-xs font-semibold text-accent">
              {t("step2.installmentShare", { percent: sharePercent })}
            </span>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

          <NumberField
            label={t("step2.salesInstallmentLabel")}
            unit={t("step2.pcsUnit")}
            value={salesInstallment}
            maxLength={8}
            disabled={noInstallments}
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

        {parsedTotal !== null && parsedTotal > 0 && !noInstallments ? (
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

        <div className="flex flex-col gap-3 border-t border-hairline pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] leading-5 font-semibold text-ink">
              {t("step2.providersHeading")}
            </h3>
            <Chip
              label={t("sales.noInstallmentsChip")}
              checked={noInstallments}
              onChange={() => onNoInstallmentsChange(!noInstallments)}
            />
          </div>

          {noInstallments ? (
            <p className="rounded-xl border border-hairline bg-bg-grouped px-3.5 py-2.5 text-[13px] leading-[18px] text-ink-secondary">
              {t("step2.cashOnlyHint")}
            </p>
          ) : (
            <>
              {groupedProviders.map((group) => (
                <div key={group.category} className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-ink-secondary">
                    {t(`step2.providerGroups.${group.category}`)}
                  </span>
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

              {!addingProvider ? (
                <div>
                  <button
                    type="button"
                    onClick={() => setAddingProvider(true)}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-hairline bg-bg-grouped px-3.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Plus className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t("sales.addProviderChip")}</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => void handleCreateProvider(e)}
                  className="flex items-end gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <TextField
                      label={t("sales.newProviderLabel")}
                      value={newProviderName}
                      onChange={(e) => setNewProviderName(e.target.value)}
                      placeholder="BFI Finance..."
                      maxLength={80}
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="desktop"
                    loading={providerBusy}
                    disabled={newProviderName.trim().length < 2}
                  >
                    {t("brands.saveChip")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="desktop"
                    onClick={() => {
                      setAddingProvider(false);
                      setNewProviderName("");
                    }}
                  >
                    {t("brands.cancelChip")}
                  </Button>
                </form>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
