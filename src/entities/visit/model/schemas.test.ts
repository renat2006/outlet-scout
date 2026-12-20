import { describe, expect, it } from "vitest";
import { adminVisitFiltersSchema, visitSubmissionSchema } from "./schemas";

const VALID_UUID = "11111111-2222-4333-8444-555555555555";
const PHOTO_UUID = "22222222-3333-4444-8555-666666666666";
const OUTLET_UUID = "33333333-4444-4555-8666-777777777777";
const MALL_UUID = "44444444-5555-4666-8777-888888888888";

function validSubmission() {
  return {
    clientSubmissionId: VALID_UUID,
    clientCreatedAt: "2026-12-12T01:00:00.000Z",
    outlet: { existingOutletId: OUTLET_UUID },
    brandSlugs: ["samsung", "xiaomi"],
    salesTotal: 120,
    salesInstallment: 50,
    installmentStatus: "yes" as const,
    providerSlugs: ["kredivo"],
    photoMediaIds: [PHOTO_UUID],
  };
}

describe("visitSubmissionSchema v2", () => {
  it("accepts a valid visit payload without requiring manual multibrand or salesSource", () => {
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

  it("rejects empty brands", () => {
    const parsed = visitSubmissionSchema.safeParse({
      ...validSubmission(),
      brandSlugs: [],
    });
    expect(parsed.success).toBe(false);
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

  it("rejects unknown installmentStatus and requires providers when installments exist", () => {
    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        installmentStatus: "unknown",
      }).success,
    ).toBe(false);

    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        salesInstallment: 30,
        providerSlugs: [],
      }).success,
    ).toBe(false);

    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        salesInstallment: 0,
        installmentStatus: "no",
        providerSlugs: [],
      }).success,
    ).toBe(true);
  });

  it("accepts https:// audioLink directly without consent checkbox blockade and rejects http://", () => {
    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        audioLink: "https://example.com/voice.m4a",
      }).success,
    ).toBe(true);

    expect(
      visitSubmissionSchema.safeParse({
        ...validSubmission(),
        audioLink: "http://example.com/voice.m4a",
      }).success,
    ).toBe(false);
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
  it("parses valid filters including mall and drops invalid values without throwing", () => {
    const parsed = adminVisitFiltersSchema.parse({
      city: "not-a-uuid",
      mall: MALL_UUID,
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
      mall: MALL_UUID,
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
