"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { AdminVisitFilters } from "@/entities/visit";
import { ButtonLink, ChevronDown, Select, type SelectOption, TextField } from "@/shared/ui";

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
  mallOptions: readonly SelectOption[];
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
    mall: string;
    agent: string;
    brand: string;
    provider: string;
    noProvider: string;
    gps: string;
    review: string;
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
  mallOptions,
  agentOptions,
  brandOptions,
  providerOptions,
  excludeProviderOptions,
  gpsOptions,
  reviewOptions,
  labels,
}: VisitsFilterFormProps) {
  const t = useTranslations("admin.visits.quick");
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const debounceRef = useRef<number | null>(null);
  const [searchValue, setSearchValue] = useState(filters.q ?? "");

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    };
  }, []);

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

  const [expanded, setExpanded] = useState(activeDropdownCount > 0);

  const pushCurrentForm = (overrideView?: string) => {
    const form = formRef.current;
    if (!form) return;
    const fd = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, val] of fd.entries()) {
      if (typeof val === "string" && val.trim() !== "") {
        params.set(key, val.trim());
      }
    }
    const nextView = overrideView !== undefined ? overrideView : (filters.view ?? "");
    if (nextView) {
      params.set("view", nextView);
    } else {
      params.delete("view");
    }
    const query = params.toString();
    router.replace(query ? `${basePath}?${query}` : basePath, { scroll: false });
  };

  return (
    <form
      ref={formRef}
      method="get"
      action={basePath}
      onSubmit={(e) => {
        e.preventDefault();
        pushCurrentForm();
      }}
      className="flex flex-col gap-2 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-2.5"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 [&_label]:sr-only">
          <TextField
            type="search"
            className="min-h-11!"
            name="q"
            label={labels.search}
            value={searchValue}
            onChange={(e) => {
              setSearchValue(e.target.value);
              if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
              debounceRef.current = window.setTimeout(() => {
                pushCurrentForm();
              }, 280);
            }}
            placeholder={labels.searchPlaceholder}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
          onChange={() => pushCurrentForm()}
        />
        <Select
          name="mall"
          label={labels.mall}
          defaultValue={filters.mall ?? ""}
          options={mallOptions}
          onChange={() => pushCurrentForm()}
        />
        <Select
          name="agent"
          label={labels.agent}
          defaultValue={filters.agent ?? ""}
          options={agentOptions}
          onChange={() => pushCurrentForm()}
        />
        <Select
          name="brand"
          label={labels.brand}
          defaultValue={filters.brand ?? ""}
          options={brandOptions}
          onChange={() => pushCurrentForm()}
        />
        <Select
          name="provider"
          label={labels.provider}
          defaultValue={filters.provider ?? ""}
          options={providerOptions}
          onChange={() => pushCurrentForm()}
        />
        <Select
          name="noProvider"
          label={labels.noProvider}
          defaultValue={filters.noProvider ?? ""}
          options={excludeProviderOptions}
          onChange={() => pushCurrentForm()}
        />
        <Select
          name="gps"
          label={labels.gps}
          defaultValue={filters.gps ?? ""}
          options={gpsOptions}
          onChange={() => pushCurrentForm()}
        />
        <Select
          name="review"
          label={labels.review}
          defaultValue={filters.review ?? ""}
          options={reviewOptions}
          onChange={() => pushCurrentForm()}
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
              type="button"
              aria-pressed={selected}
              onClick={() => pushCurrentForm(next)}
              className={`min-h-11 cursor-pointer rounded-xl border px-1.5 sm:max-lg:px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                selected
                  ? "border-accent bg-accent-soft text-accent"
                  : "border-hairline bg-bg text-ink hover:bg-fill"
              }`}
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
