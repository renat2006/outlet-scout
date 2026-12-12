import { describe, expect, it } from "vitest";
import {
  buildNameI18n,
  cityInputSchema,
  countryInputSchema,
  localizedName,
  slugifyCityName,
} from "./schemas";

const VALID_UUID = "11111111-2222-4333-8444-555555555555";

describe("countryInputSchema", () => {
  it("parses valid form values and normalizes ISO/currency to uppercase", () => {
    const parsed = countryInputSchema.safeParse({
      isoCode: " id ",
      nameEn: "Indonesia",
      nameId: "Indonesia",
      nameRu: "Индонезия",
      currency: "idr",
      defaultLocale: "id",
      centerLat: "-2.5",
      centerLng: "118.0",
      defaultZoom: "5",
      isActive: "on",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.isoCode).toBe("ID");
      expect(parsed.data.currency).toBe("IDR");
      expect(parsed.data.timezone).toBe("Asia/Jakarta");
      expect(parsed.data.isActive).toBe(true);
      expect(parsed.data.centerLat).toBe(-2.5);
    }
  });

  it("rejects invalid IANA timezones", () => {
    const parsed = countryInputSchema.safeParse({
      isoCode: "ID",
      nameEn: "Indonesia",
      currency: "IDR",
      defaultLocale: "id",
      timezone: "Invalid/Zone",
      centerLat: "-2.5",
      centerLng: "118.0",
      defaultZoom: "5",
      isActive: "on",
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects invalid ISO codes, empty coordinates, and out-of-range zoom", () => {
    expect(
      countryInputSchema.safeParse({
        isoCode: "IND",
        nameEn: "Indonesia",
        currency: "IDR",
        defaultLocale: "id",
        centerLat: "",
        centerLng: "118",
        defaultZoom: "1",
        isActive: undefined,
      }).success,
    ).toBe(false);
  });
});

describe("cityInputSchema", () => {
  it("auto-generates slug from nameEn when slug is empty", () => {
    const parsed = cityInputSchema.safeParse({
      countryId: VALID_UUID,
      slug: "",
      nameEn: "South Jakarta",
      nameId: "Jakarta Selatan",
      nameRu: "",
      centerLat: "-6.2615",
      centerLng: "106.8106",
      defaultZoom: "12",
      isActive: undefined,
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.slug).toBe("south-jakarta");
      expect(parsed.data.isActive).toBe(false);
      expect(parsed.data.nameRu).toBeUndefined();
    }
  });

  it("rejects malformed slugs and out-of-range coordinates", () => {
    expect(
      cityInputSchema.safeParse({
        countryId: VALID_UUID,
        slug: "Bad Slug!",
        nameEn: "Surabaya",
        centerLat: "-95",
        centerLng: "112.75",
        defaultZoom: "12",
        isActive: "on",
      }).success,
    ).toBe(false);
  });
});

describe("localizedName and helpers", () => {
  it("resolves locale and falls back to en", () => {
    const names = buildNameI18n({ nameEn: "Surabaya", nameRu: "Сурабая", nameId: "" });
    expect(names).toEqual({ en: "Surabaya", ru: "Сурабая" });
    expect(localizedName(names, "ru")).toBe("Сурабая");
    expect(localizedName(names, "id")).toBe("Surabaya");
    expect(slugifyCityName("Bandung Raya!")).toBe("bandung-raya");
  });
});
