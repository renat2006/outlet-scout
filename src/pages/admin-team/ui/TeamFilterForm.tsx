"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { TeamUserFilters } from "@/entities/user";
import { ButtonLink, Select, type SelectOption, TextField } from "@/shared/ui";

interface TeamFilterFormProps {
  basePath: string;
  filters: TeamUserFilters;
  roleOptions: readonly SelectOption[];
  statusOptions: readonly SelectOption[];
  labels: {
    search: string;
    searchPlaceholder: string;
    role: string;
    status: string;
    reset: string;
  };
}

export function TeamFilterForm({
  basePath,
  filters,
  roleOptions,
  statusOptions,
  labels,
}: TeamFilterFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const debounceRef = useRef<number | null>(null);
  const [searchValue, setSearchValue] = useState(filters.q ?? "");

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    };
  }, []);

  const pushCurrentForm = () => {
    const form = formRef.current;
    if (!form) return;
    const fd = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, val] of fd.entries()) {
      if (typeof val === "string" && val.trim() !== "") {
        params.set(key, val.trim());
      }
    }
    const query = params.toString();
    router.replace(query ? `${basePath}?${query}` : basePath, { scroll: false });
  };

  const hasFilters = Boolean(filters.q || filters.role || filters.status);

  return (
    <form
      ref={formRef}
      method="get"
      action={basePath}
      onSubmit={(e) => {
        e.preventDefault();
        pushCurrentForm();
      }}
      className="grid grid-cols-1 gap-3 rounded-[var(--radius-desktop-card)] border border-hairline bg-bg p-3.5 sm:grid-cols-2 sm:p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
    >
      <TextField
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
      <Select
        name="role"
        label={labels.role}
        defaultValue={filters.role ?? ""}
        options={roleOptions}
        onChange={() => pushCurrentForm()}
      />
      <Select
        name="status"
        label={labels.status}
        defaultValue={filters.status ?? ""}
        options={statusOptions}
        onChange={() => pushCurrentForm()}
      />
      {hasFilters ? (
        <div className="flex items-end">
          <ButtonLink href={basePath} variant="secondary" size="desktop">
            {labels.reset}
          </ButtonLink>
        </div>
      ) : null}
    </form>
  );
}
