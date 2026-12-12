import "server-only";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  brands,
  cities,
  countries,
  getDb,
  installmentProviders,
  media,
  outlets,
  visitBrands,
  visitProviders,
  visits,
} from "@/shared/db";
import { classifyGpsStatus, type GpsStatus } from "../model/gps";
import type { VisitSubmissionInput } from "../model/schemas";
import type { RecentVisitItem } from "../model/types";

export type SubmitVisitResult =
  | { ok: true; id: string; duplicate: true }
  | { ok: true; id: string; duplicate: false; gpsStatus: GpsStatus; distanceM: number | null }
  | { ok: false; status: 400; error: string };

export async function submitVisit(
  userId: string,
  input: VisitSubmissionInput,
): Promise<SubmitVisitResult> {
  const db = getDb();

  return db.transaction(async (tx) => {
    const [existingVisit] = await tx
      .select({ id: visits.id, agentId: visits.agentId })
      .from(visits)
      .where(eq(visits.clientSubmissionId, input.clientSubmissionId))
      .limit(1);

    if (existingVisit) {
      if (existingVisit.agentId !== userId) {
        return { ok: false, status: 400, error: "invalid_submission_id" };
      }
      return { ok: true, id: existingVisit.id, duplicate: true };
    }

    let outletId: string;
    let cityId: string;
    let countryId: string;

    if ("existingOutletId" in input.outlet) {
      const [row] = await tx
        .select({
          outletId: outlets.id,
          cityId: cities.id,
          countryId: countries.id,
        })
        .from(outlets)
        .innerJoin(cities, eq(outlets.cityId, cities.id))
        .innerJoin(countries, eq(cities.countryId, countries.id))
        .where(
          and(
            eq(outlets.id, input.outlet.existingOutletId),
            eq(cities.isActive, true),
            isNull(cities.archivedAt),
            eq(countries.isActive, true),
            isNull(countries.archivedAt),
          ),
        )
        .limit(1);

      if (!row) {
        return { ok: false, status: 400, error: "invalid_outlet" };
      }

      outletId = row.outletId;
      cityId = row.cityId;
      countryId = row.countryId;
    } else {
      const next = input.outlet.new;
      const [cityRow] = await tx
        .select({ cityId: cities.id, countryId: countries.id })
        .from(cities)
        .innerJoin(countries, eq(cities.countryId, countries.id))
        .where(
          and(
            eq(cities.id, next.cityId),
            eq(cities.isActive, true),
            isNull(cities.archivedAt),
            eq(countries.isActive, true),
            isNull(countries.archivedAt),
          ),
        )
        .limit(1);

      if (!cityRow) {
        return { ok: false, status: 400, error: "invalid_city" };
      }

      const [createdOutlet] = await tx
        .insert(outlets)
        .values({
          cityId: cityRow.cityId,
          storeName: next.storeName,
          mallName: next.mallName ?? null,
          floor: next.floor ?? null,
          unitNo: next.unitNo ?? null,
          location: { x: next.lng, y: next.lat },
          gmapsUrl: next.gmapsUrl ?? null,
          locationSource: next.locationSource,
          createdBy: userId,
        })
        .returning({ id: outlets.id });

      if (!createdOutlet) {
        return { ok: false, status: 400, error: "invalid_outlet" };
      }

      outletId = createdOutlet.id;
      cityId = cityRow.cityId;
      countryId = cityRow.countryId;
    }

    const uniqueBrandSlugs = [...new Set(input.brandSlugs)];
    const resolvedBrands =
      uniqueBrandSlugs.length > 0
        ? await tx
            .select({ id: brands.id, slug: brands.slug })
            .from(brands)
            .where(and(inArray(brands.slug, uniqueBrandSlugs), eq(brands.isActive, true)))
        : [];
    if (resolvedBrands.length !== uniqueBrandSlugs.length) {
      return { ok: false, status: 400, error: "invalid_brands" };
    }

    const uniqueProviderSlugs = [...new Set(input.providerSlugs)];
    const resolvedProviders =
      uniqueProviderSlugs.length > 0
        ? await tx
            .select({ id: installmentProviders.id, slug: installmentProviders.slug })
            .from(installmentProviders)
            .where(
              and(
                eq(installmentProviders.countryId, countryId),
                inArray(installmentProviders.slug, uniqueProviderSlugs),
                eq(installmentProviders.isActive, true),
              ),
            )
        : [];
    if (resolvedProviders.length !== uniqueProviderSlugs.length) {
      return { ok: false, status: 400, error: "invalid_providers" };
    }

    const uniquePhotoIds = [...new Set(input.photoMediaIds)];
    if (uniquePhotoIds.length < 1 || uniquePhotoIds.length > 10) {
      return { ok: false, status: 400, error: "invalid_media" };
    }

    const allMediaIds = input.audioMediaId
      ? [...uniquePhotoIds, input.audioMediaId]
      : uniquePhotoIds;
    const pendingMedia = await tx
      .select({ id: media.id, kind: media.kind })
      .from(media)
      .where(
        and(
          inArray(media.id, allMediaIds),
          eq(media.uploadedBy, userId),
          eq(media.status, "pending"),
        ),
      );

    if (pendingMedia.length !== allMediaIds.length) {
      return { ok: false, status: 400, error: "invalid_media" };
    }

    const mediaById = new Map(pendingMedia.map((item) => [item.id, item.kind]));
    for (const photoId of uniquePhotoIds) {
      if (mediaById.get(photoId) !== "photo") {
        return { ok: false, status: 400, error: "invalid_media" };
      }
    }
    if (input.audioMediaId && mediaById.get(input.audioMediaId) !== "audio") {
      return { ok: false, status: 400, error: "invalid_media" };
    }

    let distanceM: number | null = null;
    if (input.agentLat !== undefined && input.agentLng !== undefined) {
      const distRows = await tx.execute<{ distance_m: number | null }>(
        sql`select round(
              ST_Distance(
                ST_SetSRID(${outlets.location}, 4326)::geography,
                ST_SetSRID(ST_MakePoint(${input.agentLng}, ${input.agentLat}), 4326)::geography
              )
            )::int as distance_m
            from ${outlets}
            where ${outlets.id} = ${outletId}
            limit 1`,
      );
      const rawDist = distRows[0]?.distance_m;
      distanceM =
        typeof rawDist === "number"
          ? rawDist
          : rawDist !== null && rawDist !== undefined
            ? Number(rawDist)
            : null;
    }

    const gpsStatus = classifyGpsStatus(distanceM, input.agentAccuracyM ?? null);
    const installmentStatus =
      input.salesInstallment > 0 || resolvedProviders.length > 0 ? "yes" : "no";

    const [createdVisit] = await tx
      .insert(visits)
      .values({
        clientSubmissionId: input.clientSubmissionId,
        outletId,
        cityId,
        agentId: userId,
        isMultibrand: input.isMultibrand,
        customBrandsText: input.customBrandsText ?? null,
        salesTotal: input.salesTotal,
        salesInstallment: input.salesInstallment,
        installmentStatus,
        salesSource: input.salesSource,
        customProvidersText: input.customProvidersText ?? null,
        notes: input.notes ?? null,
        audioLink: input.audioLink ?? null,
        agentLocation:
          input.agentLat !== undefined && input.agentLng !== undefined
            ? { x: input.agentLng, y: input.agentLat }
            : null,
        agentAccuracyM: input.agentAccuracyM ?? null,
        gpsCapturedAt: input.gpsCapturedAt ? new Date(input.gpsCapturedAt) : null,
        distanceM,
        gpsStatus,
        reviewStatus: "new",
        clientCreatedAt: new Date(input.clientCreatedAt),
      })
      .returning({ id: visits.id });

    if (!createdVisit) {
      return { ok: false, status: 400, error: "submit_failed" };
    }

    if (resolvedBrands.length > 0) {
      await tx.insert(visitBrands).values(
        resolvedBrands.map((brand) => ({
          visitId: createdVisit.id,
          brandId: brand.id,
        })),
      );
    }

    if (resolvedProviders.length > 0) {
      await tx.insert(visitProviders).values(
        resolvedProviders.map((provider) => ({
          visitId: createdVisit.id,
          providerId: provider.id,
        })),
      );
    }

    await tx
      .update(media)
      .set({ status: "attached", visitId: createdVisit.id })
      .where(inArray(media.id, allMediaIds));

    return {
      ok: true,
      id: createdVisit.id,
      duplicate: false,
      gpsStatus,
      distanceM,
    };
  });
}

export async function listMyRecentVisits(userId: string, limit = 5): Promise<RecentVisitItem[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: visits.id,
      outletName: outlets.storeName,
      mallName: outlets.mallName,
      createdAt: visits.createdAt,
      gpsStatus: visits.gpsStatus,
      distanceM: visits.distanceM,
      photoCount: sql<number>`count(${media.id}) filter (where ${media.kind} = 'photo')::int`,
    })
    .from(visits)
    .innerJoin(outlets, eq(visits.outletId, outlets.id))
    .leftJoin(media, eq(media.visitId, visits.id))
    .where(eq(visits.agentId, userId))
    .groupBy(visits.id, outlets.storeName, outlets.mallName)
    .orderBy(desc(visits.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
}
