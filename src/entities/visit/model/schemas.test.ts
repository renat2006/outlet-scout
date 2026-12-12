import { describe, expect, it } from "vitest";
import { adminVisitFiltersSchema, visitSubmissionSchema } from "./schemas";

const VALID_UUID = "11111111-2222-4333-8444-555555555555";
const PHOTO_UUID = "22222222-3333-4444-8555-666666666666";
const OUTLET_UUID = "33333333-4444-4555-8666-777777777777";

function validSubmission() {
  return {
    clientSubmissionId: VALID_UUID,
    clientCreatedAt: "2026-12-12T01:00:00.000Z",
    outlet: { existingOutletId: OUTLET_UUID },
    brandSlugs: ["samsung", "xiaomi"],
    isMultibrand: true,
    salesTotal: 120,
    salesInstallment: 50,
    salesSource: "owner" as const,
    providerSlugs: ["kredivo"],
    photoMediaIds: [PHOTO_UUID],
  };
}

describe("visitSubmissionSchema", () => {
  it("accepts a valid existing-outlet visit payload", () => {
    const parsed = visitSubmissionSchema.safeParse(validSubmission());
    expect(parsed.success).toBe(true);
  });

  it("rejects salesInstallment greater than salesTotal", () => {
    const parsed = visitSubmissionSchema.safeParse({
      ...validSubmission(),
      salesTotal: 40,
      salesInstallment: 41,
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects empty brands when customBrandsText is also empty", () => {
    const parsed = visitSubmissionSchema.safeParse({
      ...validSubmission(),
      brandSlugs: [],
      customBrandsText: "   ",
    });
    expect(parsed.success).toBe(false);

    const withCustom = visitSubmissionSchema.safeParse({
      ...validSubmission(),
      brandSlugs: [],
      customBrandsText: "Advan",
    });
    expect(withCustom.success).toBe(true);
  });

  it("rejects zero photos or more than 10 photos", () => {
    expect(
      visitSubmissionSchema.safeParse({ ...validSubmission(), photoMediaIds: [] }).success,
    ).toBe(false);

    const elevenPhotos = Array.from(
      { length: 11 },
      (_, idx) => `22222222-3333-4444-8555-6666666666${String(idx).padStart(2, "0")}`,
    );
    expect(
      visitSubmissionSchema.safeParse({ ...validSubmission(), photoMediaIds: elevenPhotos })
        .success,
    ).toBe(false);
  });

  it("rejects contradictory multibrand=false when 2+ brands are selected", () => {
    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        brandSlugs: ["samsung", "apple"],
        isMultibrand: false,
      }).success,
    ).toBe(false);
  });

  it("requires audioConsent=true for audioLink or audioMediaId and rejects http:// audioLink", () => {
    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        audioLink: "https://example.com/voice.m4a",
      }).success,
    ).toBe(false);

    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        audioLink: "http://example.com/voice.m4a",
        audioConsent: true,
      }).success,
    ).toBe(false);

    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        audioLink: "https://example.com/voice.m4a",
        audioConsent: true,
      }).success,
    ).toBe(true);
  });

  it("rejects contradictory installmentStatus=no when installment sales or providers exist", () => {
    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        installmentStatus: "no",
      }).success,
    ).toBe(false);
  });
});

describe("adminVisitFiltersSchema", () => {
  it("parses valid filters and drops invalid values without throwing", () => {
    const parsed = adminVisitFiltersSchema.parse({
      city: "not-a-uuid",
      brand: "samsung",
      provider: "",
      noProvider: "kredivo",
      gps: "invalid",
      review: "verified",
      q: "  Sumber Roxy  ",
      visit: VALID_UUID,
    });

    expect(parsed).toEqual({
      city: undefined,
      brand: "samsung",
      provider: undefined,
      noProvider: "kredivo",
      gps: undefined,
      review: "verified",
      q: "Sumber Roxy",
      visit: VALID_UUID,
    });
  });

  it("handles array search params cleanly", () => {
    const parsed = adminVisitFiltersSchema.parse({
      city: [VALID_UUID, "ignored"],
      gps: ["near"],
    });
    expect(parsed.city).toBe(VALID_UUID);
    expect(parsed.gps).toBe("near");
  });
});
