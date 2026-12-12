"use client";

import { type FormEvent, useState, useTransition } from "react";
import type { CountryProviderSummary, ProviderCategory } from "@/entities/geo";
import { useRouter } from "@/shared/i18n";
import { Button, Plus, Select, type SelectOption, TextField } from "@/shared/ui";
import {
  addCountryProvider,
  seedCountryPresetProviders,
  toggleCountryProviderActive,
} from "../api/actions";

interface CountryProvidersManagerProps {
  countryId: string;
  isoCode: string;
  providers: CountryProviderSummary[];
  categoryOptions: readonly SelectOption[];
  labels: {
    heading: string;
    empty: string;
    loadPresets: string;
    nameLabel: string;
    namePlaceholder: string;
    categoryLabel: string;
    addButton: string;
    activeTag: string;
    hiddenTag: string;
    actionFailed: string;
  };
}

export function CountryProvidersManager({
  countryId,
  isoCode,
  providers,
  categoryOptions,
  labels,
}: CountryProvidersManagerProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ProviderCategory>("bnpl");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    setError(null);
    startTransition(async () => {
      const res = await addCountryProvider(countryId, name, category);
      if (!res.ok) {
        setError(labels.actionFailed);
        return;
      }
      setName("");
      router.refresh();
    });
  };

  const handleToggle = (providerId: string, nextActive: boolean) => {
    setError(null);
    startTransition(async () => {
      const res = await toggleCountryProviderActive(providerId, nextActive);
      if (!res.ok) {
        setError(labels.actionFailed);
        return;
      }
      router.refresh();
    });
  };

  const handleLoadPresets = () => {
    setError(null);
    startTransition(async () => {
      const res = await seedCountryPresetProviders(countryId, isoCode);
      if (!res.ok) {
        setError(labels.actionFailed);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink-secondary">{labels.heading}</h3>
        <Button
          type="button"
          variant="secondary"
          size="desktop"
          loading={isPending}
          onClick={handleLoadPresets}
        >
          {labels.loadPresets}
        </Button>
      </div>

      <div className="flex flex-col gap-4 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-4">
        {providers.length === 0 ? (
          <p className="text-sm text-ink-secondary">{labels.empty}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {providers.map((provider) => (
              <button
                key={provider.id}
                type="button"
                disabled={isPending}
                aria-pressed={provider.isActive}
                onClick={() => handleToggle(provider.id, !provider.isActive)}
                className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60 ${
                  provider.isActive
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-hairline bg-bg-grouped text-ink-secondary line-through hover:bg-fill"
                }`}
              >
                <span>{provider.name}</span>
                <span className="sr-only">
                  ({provider.isActive ? labels.activeTag : labels.hiddenTag})
                </span>
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:items-end"
        >
          <TextField
            label={labels.nameLabel}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={labels.namePlaceholder}
            maxLength={80}
          />
          <Select
            label={labels.categoryLabel}
            value={category}
            onChange={(event) => setCategory(event.target.value as ProviderCategory)}
            options={categoryOptions}
          />
          <Button
            type="submit"
            variant="secondary"
            size="desktop"
            disabled={!name.trim()}
            loading={isPending}
            icon={<Plus className="size-4 shrink-0" aria-hidden="true" />}
          >
            {labels.addButton}
          </Button>
        </form>

        {error ? (
          <p role="alert" className="text-xs text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
