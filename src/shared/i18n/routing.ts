import { defineRouting } from "next-intl/routing";

export const LOCALES = ["en", "id", "ru"] as const;
export type AppLocale = (typeof LOCALES)[number];

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: "English",
  id: "Bahasa Indonesia",
  ru: "Русский",
};

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: "en",
  localeDetection: true,
});

export function isAppLocale(value: string): value is AppLocale {
  return (LOCALES as readonly string[]).includes(value);
}
