"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { AdminVisitFilters } from "@/entities/visit";
import { Button, ButtonLink, ChevronDown, Select, type SelectOption, TextField } from "@/shared/ui";

const views = {
  all: { all: "", queue: "queue", large: "large", cash: "cash" },
  queue: { all: "", queue: "", large: "large", cash: "cash" },
  large: { all: "", queue: "queue", large: "", cash: "potential" },
  cash: { all: "", queue: "queue", large: "potential", cash: "" },
  potential: { all: "", queue: "queue", large: "cash", cash: "large" },
} as const;

interface VisitsFilterFormProps {
  basePath: string;
  filters: AdminVisitFilters;
  cityOptions: readonly SelectOption[];
  agentOptions: readonly SelectOption[];
  brandOptions: readonly SelectOption[];
  providerOptions: readonly SelectOption[];
  excludeProviderOptions: readonly SelectOption[];
  gpsOptions: readonly SelectOption[];
  reviewOptions: readonly SelectOption[];
  labels: {
    search: string;
    searchPlaceholder: string;
    city: string;
    agent: string;
    brand: string;
    provider: string;
    noProvider: string;
    gps: string;
    review: string;
    apply: string;
    reset: string;
    toggleFilters: string;
    toggleFiltersCount: string;
    conflictWarning?: string;
  };
}

export function VisitsFilterForm({
  basePath,
  filters,
  cityOptions,
  agentOptions,
  brandOptions,
  providerOptions,
  excludeProviderOptions,
  gpsOptions,
  reviewOptions,
  labels,
}: VisitsFilterFormProps) {
  const t = useTranslations("admin.visits.quick");
  const activeDropdownCount = [
    filters.city,
    filters.agent,
    filters.brand,
    filters.provider,
    filters.noProvider,
    filters.gps,
    filters.review,
  ].filter(Boolean).length;

  const [expanded, setExpanded] = useState(activeDropdownCount > 0);

  return (
    <form
      method="get"
      action={basePath}
      className="flex flex-col gap-2 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-2.5"
    >
      <div className="flex flex-col gap-2.5 sm:max-lg:flex-row sm:max-lg:items-center">
        <div className="min-w-0 flex-1 [&_label]:sr-only">
          <TextField
            type="search"
            className="min-h-11!"
            name="q"
            label={labels.search}
            defaultValue={filters.q ?? ""}
            placeholder={labels.searchPlaceholder}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 [&>*]:flex-1 [&>*]:px-2">
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-desktop-control)] border border-hairline bg-bg px-3 text-sm font-medium text-ink hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span>
              {activeDropdownCount > 0 ? labels.toggleFiltersCount : labels.toggleFilters}
            </span>
            <ChevronDown
              className={`size-4 shrink-0 text-ink-secondary transition-transform ${
                expanded ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>
          <Button
            type="submit"
            name="view"
            value={filters.view ?? ""}
            variant="primary"
            size="desktop"
          >
            {labels.apply}
          </Button>
          {activeDropdownCount || filters.q || filters.view ? (
            <ButtonLink href={basePath} variant="secondary" size="desktop">
              {labels.reset}
            </ButtonLink>
          ) : null}
        </div>
      </div>

      <div
        className={`${
          expanded ? "grid" : "hidden"
        } grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid-cols-2`}
      >
        <Select
          name="city"
          label={labels.city}
          defaultValue={filters.city ?? ""}
          options={cityOptions}
        />
        <Select
          name="agent"
          label={labels.agent}
          defaultValue={filters.agent ?? ""}
          options={agentOptions}
        />
        <Select
          name="brand"
          label={labels.brand}
          defaultValue={filters.brand ?? ""}
          options={brandOptions}
        />
        <Select
          name="provider"
          label={labels.provider}
          defaultValue={filters.provider ?? ""}
          options={providerOptions}
        />
        <Select
          name="noProvider"
          label={labels.noProvider}
          defaultValue={filters.noProvider ?? ""}
          options={excludeProviderOptions}
        />
        <Select
          name="gps"
          label={labels.gps}
          defaultValue={filters.gps ?? ""}
          options={gpsOptions}
        />
        <Select
          name="review"
          label={labels.review}
          defaultValue={filters.review ?? ""}
          options={reviewOptions}
        />
      </div>

      <fieldset
        className="grid grid-cols-2 gap-1.5 sm:max-lg:flex sm:max-lg:flex-wrap"
        aria-label={t("label")}
      >
        {(["all", "queue", "large", "cash"] as const).map((item) => {
          const current = filters.view ?? "all";
          const selected =
            current === item || (current === "potential" && (item === "large" || item === "cash"));
          const next = views[current][item];
          return (
            <button
              key={item}
              type="submit"
              name="view"
              value={next}
              aria-pressed={selected}
              className={`min-h-11 cursor-pointer rounded-xl border px-1.5 sm:max-lg:px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${selected ? "border-accent bg-accent-soft text-accent" : "border-hairline bg-bg text-ink hover:bg-fill"}`}
            >
              {t(item)}
            </button>
          );
        })}
      </fieldset>
      {filters.view ? (
        <p className="text-[13px] text-ink-secondary">
          {t(
            filters.view === "queue"
              ? "queueHint"
              : filters.view === "potential"
                ? "potentialHint"
                : "latest",
          )}
        </p>
      ) : null}
      {labels.conflictWarning ? (
        <p role="status" className="text-xs font-medium text-warning">
          {labels.conflictWarning}
        </p>
      ) : null}
    </form>
  );
}
