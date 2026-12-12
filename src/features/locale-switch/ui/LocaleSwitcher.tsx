"use client";

import { useLocale } from "next-intl";
import {
  type AppLocale,
  isAppLocale,
  LOCALE_LABELS,
  LOCALES,
  usePathname,
  useRouter,
} from "@/shared/i18n";
import { Globe, Select } from "@/shared/ui";

interface LocaleSwitcherProps {
  label: string;
}

const OPTIONS = LOCALES.map((locale) => ({
  value: locale,
  label: LOCALE_LABELS[locale],
}));

export function LocaleSwitcher({ label }: LocaleSwitcherProps) {
  const currentLocale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const handleChange = (next: string) => {
    if (!isAppLocale(next) || next === currentLocale) return;
    const search = typeof window !== "undefined" ? window.location.search : "";
    router.replace(search ? `${pathname}${search}` : pathname, { locale: next as AppLocale });
  };

  return (
    <Select
      label={label}
      hideLabel
      value={currentLocale}
      options={OPTIONS}
      leadingIcon={<Globe className="size-5" aria-hidden="true" />}
      onChange={(event) => handleChange(event.target.value)}
    />
  );
}
