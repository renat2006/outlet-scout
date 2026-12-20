export interface IsoCountryPreset {
  isoCode: string;
  currency: string;
  timezone: string;
  defaultLocale: "en" | "id" | "ru";
  centerLat: number;
  centerLng: number;
  defaultZoom: number;
}

export const ISO_COUNTRIES: readonly IsoCountryPreset[] = [
  {
    isoCode: "ID",
    currency: "IDR",
    timezone: "Asia/Jakarta",
    defaultLocale: "id",
    centerLat: -2.5,
    centerLng: 118.0,
    defaultZoom: 5,
  },
  {
    isoCode: "PH",
    currency: "PHP",
    timezone: "Asia/Manila",
    defaultLocale: "en",
    centerLat: 12.8797,
    centerLng: 121.774,
    defaultZoom: 6,
  },
  {
    isoCode: "VN",
    currency: "VND",
    timezone: "Asia/Ho_Chi_Minh",
    defaultLocale: "en",
    centerLat: 14.0583,
    centerLng: 108.2772,
    defaultZoom: 6,
  },
  {
    isoCode: "TH",
    currency: "THB",
    timezone: "Asia/Bangkok",
    defaultLocale: "en",
    centerLat: 15.87,
    centerLng: 100.9925,
    defaultZoom: 6,
  },
  {
    isoCode: "MY",
    currency: "MYR",
    timezone: "Asia/Kuala_Lumpur",
    defaultLocale: "en",
    centerLat: 4.2105,
    centerLng: 101.9758,
    defaultZoom: 6,
  },
  {
    isoCode: "SG",
    currency: "SGD",
    timezone: "Asia/Singapore",
    defaultLocale: "en",
    centerLat: 1.3521,
    centerLng: 103.8198,
    defaultZoom: 11,
  },
  {
    isoCode: "KH",
    currency: "KHR",
    timezone: "Asia/Phnom_Penh",
    defaultLocale: "en",
    centerLat: 12.5657,
    centerLng: 104.991,
    defaultZoom: 7,
  },
  {
    isoCode: "LA",
    currency: "LAK",
    timezone: "Asia/Vientiane",
    defaultLocale: "en",
    centerLat: 19.8563,
    centerLng: 102.4955,
    defaultZoom: 6,
  },
  {
    isoCode: "MM",
    currency: "MMK",
    timezone: "Asia/Yangon",
    defaultLocale: "en",
    centerLat: 21.9162,
    centerLng: 95.956,
    defaultZoom: 6,
  },
  {
    isoCode: "IN",
    currency: "INR",
    timezone: "Asia/Kolkata",
    defaultLocale: "en",
    centerLat: 20.5937,
    centerLng: 78.9629,
    defaultZoom: 5,
  },
  {
    isoCode: "BD",
    currency: "BDT",
    timezone: "Asia/Dhaka",
    defaultLocale: "en",
    centerLat: 23.685,
    centerLng: 90.3563,
    defaultZoom: 7,
  },
  {
    isoCode: "PK",
    currency: "PKR",
    timezone: "Asia/Karachi",
    defaultLocale: "en",
    centerLat: 30.3753,
    centerLng: 69.3451,
    defaultZoom: 5,
  },
  {
    isoCode: "LK",
    currency: "LKR",
    timezone: "Asia/Colombo",
    defaultLocale: "en",
    centerLat: 7.8731,
    centerLng: 80.7718,
    defaultZoom: 7,
  },
  {
    isoCode: "UZ",
    currency: "UZS",
    timezone: "Asia/Tashkent",
    defaultLocale: "ru",
    centerLat: 41.3775,
    centerLng: 64.5853,
    defaultZoom: 6,
  },
  {
    isoCode: "KZ",
    currency: "KZT",
    timezone: "Asia/Almaty",
    defaultLocale: "ru",
    centerLat: 48.0196,
    centerLng: 66.9237,
    defaultZoom: 5,
  },
  {
    isoCode: "KG",
    currency: "KGS",
    timezone: "Asia/Bishkek",
    defaultLocale: "ru",
    centerLat: 41.2044,
    centerLng: 74.7661,
    defaultZoom: 7,
  },
  {
    isoCode: "TJ",
    currency: "TJS",
    timezone: "Asia/Dushanbe",
    defaultLocale: "ru",
    centerLat: 38.861,
    centerLng: 71.2761,
    defaultZoom: 7,
  },
  {
    isoCode: "AM",
    currency: "AMD",
    timezone: "Asia/Yerevan",
    defaultLocale: "ru",
    centerLat: 40.0691,
    centerLng: 45.0382,
    defaultZoom: 7,
  },
  {
    isoCode: "GE",
    currency: "GEL",
    timezone: "Asia/Tbilisi",
    defaultLocale: "en",
    centerLat: 42.3154,
    centerLng: 43.3569,
    defaultZoom: 7,
  },
  {
    isoCode: "AZ",
    currency: "AZN",
    timezone: "Asia/Baku",
    defaultLocale: "en",
    centerLat: 40.1431,
    centerLng: 47.5769,
    defaultZoom: 7,
  },
  {
    isoCode: "AE",
    currency: "AED",
    timezone: "Asia/Dubai",
    defaultLocale: "en",
    centerLat: 23.4241,
    centerLng: 53.8478,
    defaultZoom: 7,
  },
  {
    isoCode: "SA",
    currency: "SAR",
    timezone: "Asia/Riyadh",
    defaultLocale: "en",
    centerLat: 23.8859,
    centerLng: 45.0792,
    defaultZoom: 5,
  },
  {
    isoCode: "TR",
    currency: "TRY",
    timezone: "Europe/Istanbul",
    defaultLocale: "en",
    centerLat: 38.9637,
    centerLng: 35.2433,
    defaultZoom: 6,
  },
  {
    isoCode: "EG",
    currency: "EGP",
    timezone: "Africa/Cairo",
    defaultLocale: "en",
    centerLat: 26.8206,
    centerLng: 30.8025,
    defaultZoom: 6,
  },
  {
    isoCode: "NG",
    currency: "NGN",
    timezone: "Africa/Lagos",
    defaultLocale: "en",
    centerLat: 9.082,
    centerLng: 8.6753,
    defaultZoom: 6,
  },
  {
    isoCode: "KE",
    currency: "KES",
    timezone: "Africa/Nairobi",
    defaultLocale: "en",
    centerLat: -0.0236,
    centerLng: 37.9062,
    defaultZoom: 6,
  },
  {
    isoCode: "ZA",
    currency: "ZAR",
    timezone: "Africa/Johannesburg",
    defaultLocale: "en",
    centerLat: -30.5595,
    centerLng: 22.9375,
    defaultZoom: 5,
  },
  {
    isoCode: "BR",
    currency: "BRL",
    timezone: "America/Sao_Paulo",
    defaultLocale: "en",
    centerLat: -14.235,
    centerLng: -51.9253,
    defaultZoom: 4,
  },
  {
    isoCode: "MX",
    currency: "MXN",
    timezone: "America/Mexico_City",
    defaultLocale: "en",
    centerLat: 23.6345,
    centerLng: -102.5528,
    defaultZoom: 5,
  },
  {
    isoCode: "CO",
    currency: "COP",
    timezone: "America/Bogota",
    defaultLocale: "en",
    centerLat: 4.5709,
    centerLng: -74.2973,
    defaultZoom: 6,
  },
  {
    isoCode: "PE",
    currency: "PEN",
    timezone: "America/Lima",
    defaultLocale: "en",
    centerLat: -9.19,
    centerLng: -75.0152,
    defaultZoom: 5,
  },
  {
    isoCode: "RU",
    currency: "RUB",
    timezone: "Europe/Moscow",
    defaultLocale: "ru",
    centerLat: 55.7558,
    centerLng: 37.6173,
    defaultZoom: 4,
  },
  {
    isoCode: "BY",
    currency: "BYN",
    timezone: "Europe/Minsk",
    defaultLocale: "ru",
    centerLat: 53.7098,
    centerLng: 27.9534,
    defaultZoom: 6,
  },
  {
    isoCode: "DE",
    currency: "EUR",
    timezone: "Europe/Berlin",
    defaultLocale: "en",
    centerLat: 51.1657,
    centerLng: 10.4515,
    defaultZoom: 6,
  },
  {
    isoCode: "GB",
    currency: "GBP",
    timezone: "Europe/London",
    defaultLocale: "en",
    centerLat: 55.3781,
    centerLng: -3.436,
    defaultZoom: 5,
  },
  {
    isoCode: "US",
    currency: "USD",
    timezone: "America/New_York",
    defaultLocale: "en",
    centerLat: 39.8283,
    centerLng: -98.5795,
    defaultZoom: 4,
  },
  {
    isoCode: "JP",
    currency: "JPY",
    timezone: "Asia/Tokyo",
    defaultLocale: "en",
    centerLat: 36.2048,
    centerLng: 138.2529,
    defaultZoom: 5,
  },
  {
    isoCode: "KR",
    currency: "KRW",
    timezone: "Asia/Seoul",
    defaultLocale: "en",
    centerLat: 35.9078,
    centerLng: 127.7669,
    defaultZoom: 6,
  },
  {
    isoCode: "AU",
    currency: "AUD",
    timezone: "Australia/Sydney",
    defaultLocale: "en",
    centerLat: -25.2744,
    centerLng: 133.7751,
    defaultZoom: 4,
  },
] as const;

export function getLocalizedCountryNames(isoCode: string): {
  en: string;
  id: string;
  ru: string;
} {
  const normalized = isoCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(normalized)) {
    return { en: normalized, id: normalized, ru: normalized };
  }
  try {
    const en = new Intl.DisplayNames(["en"], { type: "region" }).of(normalized) ?? normalized;
    const id = new Intl.DisplayNames(["id"], { type: "region" }).of(normalized) ?? en;
    const ru = new Intl.DisplayNames(["ru"], { type: "region" }).of(normalized) ?? en;
    return { en, id, ru };
  } catch {
    return { en: normalized, id: normalized, ru: normalized };
  }
}

export function findIsoCountryPreset(isoCode: string): IsoCountryPreset | undefined {
  const normalized = isoCode.trim().toUpperCase();
  return ISO_COUNTRIES.find((item) => item.isoCode === normalized);
}

export function formatDistanceCompact(meters: number, locale: string): string {
  const rounded = Math.max(0, Math.round(meters));
  const unitM = locale === "ru" ? "м" : "m";
  const unitKm = locale === "ru" ? "км" : "km";
  if (rounded < 1000) {
    return `${rounded} ${unitM}`;
  }
  const km = rounded / 1000;
  const formatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits: km < 10 ? 1 : 0,
    maximumFractionDigits: km < 10 ? 1 : 0,
  });
  return `${formatter.format(km)} ${unitKm}`;
}
