import { z } from "zod";

const optionalTrimmed = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().trim().max(max).optional(),
  );

const optionalHttpsUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z
    .string()
    .trim()
    .max(500)
    .url()
    .refine((value) => value.startsWith("https://"), {
      message: "URL must use https",
    })
    .optional(),
);

const existingOutletSchema = z.object({
  existingOutletId: z.string().uuid(),
});

const newOutletSchema = z.object({
  new: z.object({
    cityId: z.string().uuid(),
    storeName: z.string().trim().min(1).max(120),
    mallName: optionalTrimmed(120),
    floor: optionalTrimmed(40),
    unitNo: optionalTrimmed(40),
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
    gmapsUrl: optionalHttpsUrl,
    locationSource: z.enum(["agent_gmaps", "agent_gps", "agent_manual"]),
  }),
});

export const visitSubmissionSchema = z
  .object({
    clientSubmissionId: z.string().uuid(),
    clientCreatedAt: z.string().datetime(),
    outlet: z.union([existingOutletSchema, newOutletSchema]),
    brandSlugs: z.array(z.string().trim().min(1).max(60)).max(50),
    customBrandsText: optionalTrimmed(200),
    isMultibrand: z.boolean(),
    salesTotal: z.number().int().min(0).max(100_000),
    salesInstallment: z.number().int().min(0).max(100_000),
    installmentStatus: z.enum(["yes", "no", "unknown"]).optional(),
    salesSource: z.enum(["pos", "owner", "staff", "estimate"]),
    providerSlugs: z.array(z.string().trim().min(1).max(60)).max(50).default([]),
    customProvidersText: optionalTrimmed(200),
    notes: optionalTrimmed(1000),
    photoMediaIds: z.array(z.string().uuid()).min(1).max(10),
    audioMediaId: z.string().uuid().optional(),
    audioLink: optionalHttpsUrl,
    audioConsent: z.boolean().optional(),
    audioConsentAt: z.string().datetime().optional(),
    agentLat: z.number().finite().min(-90).max(90).optional(),
    agentLng: z.number().finite().min(-180).max(180).optional(),
    agentAccuracyM: z.number().finite().min(0).max(100_000).optional(),
    gpsCapturedAt: z.string().datetime().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.salesInstallment > data.salesTotal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Installment sales cannot exceed total sales",
        path: ["salesInstallment"],
      });
    }

    if (data.brandSlugs.length === 0 && !data.customBrandsText) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select at least one brand or enter a custom brand",
        path: ["brandSlugs"],
      });
    }

    const uniqueSelectedBrands = new Set(
      data.brandSlugs.map((slug) => slug.trim().toLowerCase()).filter(Boolean),
    );
    const customBrandsCount = data.customBrandsText
      ? data.customBrandsText
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean).length
      : 0;
    if (uniqueSelectedBrands.size + customBrandsCount >= 2 && !data.isMultibrand) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Multibrand must be enabled when two or more brands are selected",
        path: ["isMultibrand"],
      });
    }

    if ((data.audioLink || data.audioMediaId) && data.audioConsent !== true) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Seller consent is required for audio recordings",
        path: ["audioConsent"],
      });
    }

    if (
      data.installmentStatus === "no" &&
      (data.salesInstallment > 0 ||
        data.providerSlugs.length > 0 ||
        Boolean(data.customProvidersText))
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Cash-only stores cannot include installment sales or providers",
        path: ["installmentStatus"],
      });
    }

    const hasLat = data.agentLat !== undefined;
    const hasLng = data.agentLng !== undefined;
    if (hasLat !== hasLng) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Both GPS coordinates must be provided together",
        path: ["agentLat"],
      });
    }
  });

export type VisitSubmissionInput = z.infer<typeof visitSubmissionSchema>;

export const reviewStatusSchema = z.enum(["new", "verified", "flagged"]);

const singleParam = (value: unknown) => (Array.isArray(value) ? value[0] : value);

const optionalUuidParam = z.preprocess(singleParam, z.string().uuid().optional()).catch(undefined);

const optionalSlugParam = z
  .preprocess((value) => {
    const first = singleParam(value);
    return typeof first === "string" && first.trim() === "" ? undefined : first;
  }, z.string().trim().min(1).max(60).optional())
  .catch(undefined);

const optionalQueryParam = z
  .preprocess((value) => {
    const first = singleParam(value);
    return typeof first === "string" && first.trim() === "" ? undefined : first;
  }, z.string().trim().max(100).optional())
  .catch(undefined);

export const adminVisitFiltersSchema = z.object({
  view: z
    .preprocess(singleParam, z.enum(["queue", "large", "cash", "potential"]).optional())
    .catch(undefined),
  city: optionalUuidParam,
  agent: optionalUuidParam,
  brand: optionalSlugParam,
  provider: optionalSlugParam,
  noProvider: optionalSlugParam,
  gps: z
    .preprocess(singleParam, z.enum(["near", "far", "weak", "none"]).optional())
    .catch(undefined),
  review: z.preprocess(singleParam, reviewStatusSchema.optional()).catch(undefined),
  q: optionalQueryParam,
  visit: optionalUuidParam,
});

export type AdminVisitFilters = z.infer<typeof adminVisitFiltersSchema>;
