"use client";

import { useState } from "react";
import type { AdminVisitFilters } from "@/entities/visit";
import { Button, ButtonLink, ChevronDown, Select, type SelectOption, TextField } from "@/shared/ui";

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
  const activeDropdownCount = [
    filters.city,
    filters.agent,
    filters.brand,
    filters.provider,
    filters.noProvider,
    filters.gps,
    filters.review,
  ].filter(Boolean).length;

  const [mobileOpen, setMobileOpen] = useState(activeDropdownCount > 0);

  return (
    <form
      method="get"
      action={basePath}
      className="flex flex-col gap-3 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-3.5 sm:p-4"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <TextField
            name="q"
            label={labels.search}
            defaultValue={filters.q ?? ""}
            placeholder={labels.searchPlaceholder}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[var(--radius-desktop-control)] border border-hairline bg-bg px-3 text-sm font-medium text-ink hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent sm:hidden"
          >
            <span>
              {activeDropdownCount > 0 ? labels.toggleFiltersCount : labels.toggleFilters}
            </span>
            <ChevronDown
              className={`size-4 shrink-0 text-ink-secondary transition-transform ${
                mobileOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>
          <Button type="submit" variant="primary" size="desktop">
            {labels.apply}
          </Button>
          <ButtonLink href={basePath} variant="secondary" size="desktop">
            {labels.reset}
          </ButtonLink>
        </div>
      </div>

      <div
        className={`${
          mobileOpen ? "grid" : "hidden"
        } grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7`}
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

      {labels.conflictWarning ? (
        <p role="status" className="text-xs font-medium text-warning">
          {labels.conflictWarning}
        </p>
      ) : null}
    </form>
  );
}
