import "server-only";
import {
  and,
  asc,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  isNull,
  notExists,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
import { z } from "zod";
import {
  brands,
  cities,
  countries,
  getDb,
  installmentProviders,
  malls,
  media,
  outlets,
  users,
  visitBrands,
  visitProviders,
  visits,
} from "@/shared/db";
import { classifyGpsStatus, type GpsStatus } from "../model/gps";
import type { AdminVisitFilters, VisitSubmissionInput } from "../model/schemas";
import type {
  AdminFilterOptions,
  AdminVisitDetail,
  AdminVisitExportRow,
  AdminVisitListItem,
  InstallmentAvailability,
  RecentVisitItem,
  VisitPhotoSlot,
} from "../model/types";

export type SubmitVisitResult =
  | {
      ok: true;
      id: string;
      outletId: string;
      mallId: string | null;
      duplicate: true;
      gpsStatus: GpsStatus;
      distanceM: number | null;
    }
  | {
      ok: true;
      id: string;
      outletId: string;
      mallId: string | null;
      duplicate: false;
      gpsStatus: GpsStatus;
      distanceM: number | null;
    }
  | { ok: false; status: 400; error: string };

function slugifyMallName(name: string): string {
  return name
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function submitVisit(
  userId: string,
  input: VisitSubmissionInput,
): Promise<SubmitVisitResult> {
  const db = getDb();

  try {
    return await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${input.clientSubmissionId}))`);

      const [existingVisit] = await tx
        .select({
          id: visits.id,
          outletId: visits.outletId,
          mallId: outlets.mallId,
          agentId: visits.agentId,
          gpsStatus: visits.gpsStatus,
          distanceM: visits.distanceM,
        })
        .from(visits)
        .innerJoin(outlets, eq(visits.outletId, outlets.id))
        .where(eq(visits.clientSubmissionId, input.clientSubmissionId))
        .limit(1);

      if (existingVisit) {
        if (existingVisit.agentId !== userId) {
          return { ok: false, status: 400, error: "invalid_submission_id" };
        }
        return {
          ok: true,
          id: existingVisit.id,
          outletId: existingVisit.outletId,
          mallId: existingVisit.mallId,
          duplicate: true,
          gpsStatus: existingVisit.gpsStatus,
          distanceM: existingVisit.distanceM,
        };
      }

      let existingOutletId: string | null = null;
      let resolvedMallId: string | null = null;
      let resolvedMallName: string | null = null;
      let resolvedMallAddress: string | null = null;
      let cityId: string;
      let countryId: string;

      if ("existingOutletId" in input.outlet) {
        const [row] = await tx
          .select({
            outletId: outlets.id,
            mallId: outlets.mallId,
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

        existingOutletId = row.outletId;
        resolvedMallId = row.mallId;
        cityId = row.cityId;
        countryId = row.countryId;
      } else {
        const next = input.outlet.new;
        const [cityRow] = await tx
          .select({
            cityId: cities.id,
            countryId: countries.id,
          })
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

        cityId = cityRow.cityId;
        countryId = cityRow.countryId;

        if (next.mallId) {
          const [mallRow] = await tx
            .select({ id: malls.id, name: malls.name, address: malls.address })
            .from(malls)
            .where(and(eq(malls.id, next.mallId), eq(malls.cityId, cityId)))
            .limit(1);
          if (!mallRow) {
            return { ok: false, status: 400, error: "invalid_mall" };
          }
          resolvedMallId = mallRow.id;
          resolvedMallName = mallRow.name;
          resolvedMallAddress = mallRow.address;
        } else if (next.newMall) {
          const mallSlug = slugifyMallName(next.newMall.name) || `mall-${Date.now()}`;
          const [existingMall] = await tx
            .select({ id: malls.id, name: malls.name, address: malls.address })
            .from(malls)
            .where(and(eq(malls.cityId, cityId), eq(malls.slug, mallSlug)))
            .limit(1);

          if (existingMall) {
            resolvedMallId = existingMall.id;
            resolvedMallName = existingMall.name;
            resolvedMallAddress = existingMall.address;
          } else {
            const [createdMall] = await tx
              .insert(malls)
              .values({
                cityId,
                slug: mallSlug,
                name: next.newMall.name,
                address: next.newMall.address ?? null,
                location: { x: next.newMall.lng, y: next.newMall.lat },
                osmId: next.newMall.osmId ?? null,
                source: "agent_search",
              })
              .returning({ id: malls.id, name: malls.name, address: malls.address });
            if (createdMall) {
              resolvedMallId = createdMall.id;
              resolvedMallName = createdMall.name;
              resolvedMallAddress = createdMall.address;
            }
          }
        }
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

      const mediaById = new Map(pendingMedia.map((item) => [item.id, item]));
      for (const photoId of uniquePhotoIds) {
        if (mediaById.get(photoId)?.kind !== "photo") {
          return { ok: false, status: 400, error: "invalid_media" };
        }
      }
      if (input.audioMediaId) {
        const audioItem = mediaById.get(input.audioMediaId);
        if (audioItem?.kind !== "audio") {
          return { ok: false, status: 400, error: "invalid_media" };
        }
      }

      let outletId: string;
      if (existingOutletId) {
        outletId = existingOutletId;
      } else if (!("existingOutletId" in input.outlet)) {
        const next = input.outlet.new;
        const [createdOutlet] = await tx
          .insert(outlets)
          .values({
            cityId,
            mallId: resolvedMallId,
            osmId: next.osmId ?? null,
            storeName: next.storeName,
            mallName: resolvedMallName ?? next.mallName ?? null,
            address: next.address ?? resolvedMallAddress ?? null,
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
      } else {
        return { ok: false, status: 400, error: "invalid_outlet" };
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
      const customBrandsCount = input.customBrandsText
        ? input.customBrandsText
            .split(",")
            .map((part) => part.trim())
            .filter(Boolean).length
        : 0;
      const computedMultibrand = resolvedBrands.length + customBrandsCount >= 2;

      const hasInstallmentEvidence =
        input.salesInstallment > 0 ||
        resolvedProviders.length > 0 ||
        Boolean(input.customProvidersText?.trim());
      const installmentStatus: InstallmentAvailability = hasInstallmentEvidence ? "yes" : "no";

      const hasAnyAudio = Boolean(input.audioMediaId || input.audioLink);
      const audioConsent = Boolean(hasAnyAudio);
      const audioConsentAt = hasAnyAudio
        ? input.audioConsentAt
          ? new Date(input.audioConsentAt)
          : new Date()
        : null;

      const [createdVisit] = await tx
        .insert(visits)
        .values({
          clientSubmissionId: input.clientSubmissionId,
          outletId,
          cityId,
          agentId: userId,
          isMultibrand: computedMultibrand,
          customBrandsText: input.customBrandsText ?? null,
          salesTotal: input.salesTotal,
          salesInstallment: input.salesInstallment,
          installmentStatus,
          salesSource: input.salesSource ?? "staff",
          customProvidersText: input.customProvidersText ?? null,
          notes: input.notes ?? null,
          audioLink: input.audioLink ?? null,
          audioConsent,
          audioConsentAt,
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

      const attached = await tx
        .update(media)
        .set({ status: "attached", visitId: createdVisit.id })
        .where(
          and(
            inArray(media.id, allMediaIds),
            eq(media.uploadedBy, userId),
            eq(media.status, "pending"),
          ),
        )
        .returning({ id: media.id });

      if (attached.length !== allMediaIds.length) {
        throw new Error("MEDIA_CONFLICT");
      }

      return {
        ok: true,
        id: createdVisit.id,
        outletId,
        mallId: resolvedMallId,
        duplicate: false,
        gpsStatus,
        distanceM,
      };
    });
  } catch (error) {
    if (error instanceof Error && error.message === "MEDIA_CONFLICT") {
      return { ok: false, status: 400, error: "invalid_media" };
    }
    throw error;
  }
}

export async function listMyRecentVisits(userId: string, limit = 10): Promise<RecentVisitItem[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: visits.id,
      outletName: outlets.storeName,
      mallId: outlets.mallId,
      mallName: outlets.mallName,
      floor: outlets.floor,
      unitNo: outlets.unitNo,
      cityId: visits.cityId,
      createdAt: visits.createdAt,
      gpsStatus: visits.gpsStatus,
      distanceM: visits.distanceM,
      salesTotal: visits.salesTotal,
      salesInstallment: visits.salesInstallment,
      reviewStatus: visits.reviewStatus,
      countryTimezone: countries.timezone,
      photoCount: sql<number>`count(${media.id}) filter (where ${media.kind} = 'photo')::int`,
    })
    .from(visits)
    .innerJoin(outlets, eq(visits.outletId, outlets.id))
    .innerJoin(cities, eq(visits.cityId, cities.id))
    .innerJoin(countries, eq(cities.countryId, countries.id))
    .leftJoin(media, eq(media.visitId, visits.id))
    .where(eq(visits.agentId, userId))
    .groupBy(
      visits.id,
      outlets.storeName,
      outlets.mallId,
      outlets.mallName,
      outlets.floor,
      outlets.unitNo,
      countries.timezone,
    )
    .orderBy(desc(visits.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    ...row,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function getAgentVisitDetail(
  viewerId: string,
  viewerRole: "agent" | "admin",
  visitId: string,
): Promise<AdminVisitDetail | null> {
  if (!uuidSchema.safeParse(visitId).success) {
    return null;
  }

  if (viewerRole !== "admin") {
    const [owned] = await getDb()
      .select({ id: visits.id })
      .from(visits)
      .where(and(eq(visits.id, visitId), eq(visits.agentId, viewerId)))
      .limit(1);
    if (!owned) {
      return null;
    }
  }

  return getAdminVisitDetail(visitId, { includeOutletHistory: viewerRole === "admin" });
}

const uuidSchema = z.string().uuid();

function formatAgentName(firstName: string, lastName: string | null): string {
  return [firstName, lastName].filter(Boolean).join(" ").trim();
}

function escapeIlikePattern(raw: string): string {
  return `%${raw.replace(/[%_\\]/g, "\\$&")}%`;
}

function buildAdminVisitConditions(
  db: ReturnType<typeof getDb>,
  filters: Omit<AdminVisitFilters, "visit">,
): SQL[] {
  const conditions: SQL[] = [];

  if (filters.view === "queue") {
    conditions.push(inArray(visits.reviewStatus, ["new", "flagged"]));
  } else if (filters.view) {
    conditions.push(
      sql`${visits.id} = (select recent.id from ${visits} as recent where recent.outlet_id = ${visits.outletId} order by recent.created_at desc, recent.id desc limit 1)`,
    );
    if (filters.view !== "cash") conditions.push(gte(visits.salesTotal, 150));
    if (filters.view !== "large") conditions.push(eq(visits.installmentStatus, "no"));
  }
  if (filters.city) {
    conditions.push(eq(visits.cityId, filters.city));
  }
  if (filters.mall) {
    conditions.push(eq(outlets.mallId, filters.mall));
  }
  if (filters.agent) {
    conditions.push(eq(visits.agentId, filters.agent));
  }
  if (filters.gps) {
    conditions.push(eq(visits.gpsStatus, filters.gps));
  }
  if (filters.review) {
    conditions.push(eq(visits.reviewStatus, filters.review));
  }
  if (filters.q) {
    const pattern = escapeIlikePattern(filters.q);
    const searchMatch = or(
      ilike(outlets.storeName, pattern),
      ilike(outlets.mallName, pattern),
      ilike(outlets.floor, pattern),
      ilike(outlets.unitNo, pattern),
    );
    if (searchMatch) {
      conditions.push(searchMatch);
    }
  }
  if (filters.brand) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(visitBrands)
          .innerJoin(brands, eq(brands.id, visitBrands.brandId))
          .where(and(eq(visitBrands.visitId, visits.id), eq(brands.slug, filters.brand))),
      ),
    );
  }
  if (filters.provider === "__none__") {
    conditions.push(eq(visits.installmentStatus, "no"));
  } else if (filters.provider) {
    conditions.push(
      exists(
        db
          .select({ one: sql`1` })
          .from(visitProviders)
          .innerJoin(installmentProviders, eq(installmentProviders.id, visitProviders.providerId))
          .where(
            and(
              eq(visitProviders.visitId, visits.id),
              eq(installmentProviders.slug, filters.provider),
            ),
          ),
      ),
    );
  }
  if (filters.noProvider) {
    conditions.push(
      notExists(
        db
          .select({ one: sql`1` })
          .from(visitProviders)
          .innerJoin(installmentProviders, eq(installmentProviders.id, visitProviders.providerId))
          .where(
            and(
              eq(visitProviders.visitId, visits.id),
              eq(installmentProviders.slug, filters.noProvider),
            ),
          ),
      ),
    );
  }

  return conditions;
}

export async function listAdminVisits(
  filters: Omit<AdminVisitFilters, "visit">,
  limit = 500,
): Promise<AdminVisitListItem[]> {
  const db = getDb();
  const conditions = buildAdminVisitConditions(db, filters);

  const rows = await db
    .select({
      id: visits.id,
      createdAt: visits.createdAt,
      gpsStatus: visits.gpsStatus,
      distanceM: visits.distanceM,
      reviewStatus: visits.reviewStatus,
      installmentStatus: visits.installmentStatus,
      salesTotal: visits.salesTotal,
      salesInstallment: visits.salesInstallment,
      isMultibrand: visits.isMultibrand,
      outletId: outlets.id,
      outletName: outlets.storeName,
      mallId: outlets.mallId,
      mallName: outlets.mallName,
      floor: outlets.floor,
      unitNo: outlets.unitNo,
      lat: sql<number>`ST_Y(${outlets.location})`,
      lng: sql<number>`ST_X(${outlets.location})`,
      cityId: cities.id,
      cityName: cities.nameI18n,
      countryTimezone: countries.timezone,
      agentFirstName: users.firstName,
      agentLastName: users.lastName,
      agentUsername: users.username,
      brandNames: sql<string[]>`coalesce((
        select array_agg(${brands.name} order by ${brands.sortOrder}, ${brands.name})
        from ${visitBrands}
        inner join ${brands} on ${brands.id} = ${visitBrands.brandId}
        where ${visitBrands.visitId} = ${visits.id}
      ), ARRAY[]::text[])`,
      photoCount: sql<number>`(
        select count(*)::int from ${media}
        where ${media.visitId} = ${visits.id} and ${media.kind} = 'photo'
      )`,
      hasAudio: sql<boolean>`(
        exists(
          select 1 from ${media}
          where ${media.visitId} = ${visits.id} and ${media.kind} = 'audio'
        ) or ${visits.audioLink} is not null
      )`,
    })
    .from(visits)
    .innerJoin(outlets, eq(visits.outletId, outlets.id))
    .innerJoin(cities, eq(visits.cityId, cities.id))
    .innerJoin(countries, eq(cities.countryId, countries.id))
    .innerJoin(users, eq(visits.agentId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(visits.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    gpsStatus: row.gpsStatus,
    distanceM: row.distanceM,
    reviewStatus: row.reviewStatus,
    installmentStatus: row.installmentStatus,
    salesTotal: row.salesTotal,
    salesInstallment: row.salesInstallment,
    isMultibrand: row.isMultibrand,
    outletId: row.outletId,
    outletName: row.outletName,
    mallId: row.mallId,
    mallName: row.mallName,
    floor: row.floor,
    unitNo: row.unitNo,
    lat: Number(row.lat),
    lng: Number(row.lng),
    cityId: row.cityId,
    cityName: row.cityName,
    agentName: formatAgentName(row.agentFirstName, row.agentLastName),
    agentUsername: row.agentUsername,
    brandNames: Array.isArray(row.brandNames) ? row.brandNames : [],
    photoCount: Number(row.photoCount ?? 0),
    hasAudio: Boolean(row.hasAudio),
    countryTimezone: row.countryTimezone,
  }));
}

export async function listAdminVisitsForExport(
  filters: Omit<AdminVisitFilters, "visit">,
  limit = 5_000,
): Promise<AdminVisitExportRow[]> {
  const db = getDb();
  const conditions = buildAdminVisitConditions(db, filters);

  const rows = await db
    .select({
      id: visits.id,
      createdAt: visits.createdAt,
      clientCreatedAt: visits.clientCreatedAt,
      gpsStatus: visits.gpsStatus,
      distanceM: visits.distanceM,
      reviewStatus: visits.reviewStatus,
      salesTotal: visits.salesTotal,
      salesInstallment: visits.salesInstallment,
      installmentStatus: visits.installmentStatus,
      salesSource: visits.salesSource,
      isMultibrand: visits.isMultibrand,
      customBrandsText: visits.customBrandsText,
      customProvidersText: visits.customProvidersText,
      audioConsent: visits.audioConsent,
      notes: visits.notes,
      outletId: outlets.id,
      outletName: outlets.storeName,
      mallId: outlets.mallId,
      mallName: outlets.mallName,
      floor: outlets.floor,
      unitNo: outlets.unitNo,
      lat: sql<number>`ST_Y(${outlets.location})`,
      lng: sql<number>`ST_X(${outlets.location})`,
      cityId: cities.id,
      cityName: cities.nameI18n,
      countryIso: countries.isoCode,
      countryTimezone: countries.timezone,
      agentFirstName: users.firstName,
      agentLastName: users.lastName,
      agentUsername: users.username,
      brandNames: sql<string[]>`coalesce((
        select array_agg(${brands.name} order by ${brands.sortOrder}, ${brands.name})
        from ${visitBrands}
        inner join ${brands} on ${brands.id} = ${visitBrands.brandId}
        where ${visitBrands.visitId} = ${visits.id}
      ), ARRAY[]::text[])`,
      providerNames: sql<string[]>`coalesce((
        select array_agg(${installmentProviders.name} order by ${installmentProviders.sortOrder}, ${installmentProviders.name})
        from ${visitProviders}
        inner join ${installmentProviders} on ${installmentProviders.id} = ${visitProviders.providerId}
        where ${visitProviders.visitId} = ${visits.id}
      ), ARRAY[]::text[])`,
      photoCount: sql<number>`(
        select count(*)::int from ${media}
        where ${media.visitId} = ${visits.id} and ${media.kind} = 'photo'
      )`,
      hasAudio: sql<boolean>`(
        exists(
          select 1 from ${media}
          where ${media.visitId} = ${visits.id} and ${media.kind} = 'audio'
        ) or ${visits.audioLink} is not null
      )`,
    })
    .from(visits)
    .innerJoin(outlets, eq(visits.outletId, outlets.id))
    .innerJoin(cities, eq(visits.cityId, cities.id))
    .innerJoin(countries, eq(cities.countryId, countries.id))
    .innerJoin(users, eq(visits.agentId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(visits.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    clientCreatedAt: row.clientCreatedAt.toISOString(),
    gpsStatus: row.gpsStatus,
    distanceM: row.distanceM,
    reviewStatus: row.reviewStatus,
    salesTotal: row.salesTotal,
    salesInstallment: row.salesInstallment,
    installmentStatus: row.installmentStatus,
    salesSource: row.salesSource,
    isMultibrand: row.isMultibrand,
    customBrandsText: row.customBrandsText,
    customProvidersText: row.customProvidersText,
    audioConsent: row.audioConsent,
    notes: row.notes,
    outletId: row.outletId,
    outletName: row.outletName,
    mallId: row.mallId,
    mallName: row.mallName,
    floor: row.floor,
    unitNo: row.unitNo,
    lat: Number(row.lat),
    lng: Number(row.lng),
    cityId: row.cityId,
    cityName: row.cityName,
    countryIso: row.countryIso,
    countryTimezone: row.countryTimezone,
    agentName: formatAgentName(row.agentFirstName, row.agentLastName),
    agentUsername: row.agentUsername,
    brandNames: Array.isArray(row.brandNames) ? row.brandNames : [],
    providerNames: Array.isArray(row.providerNames) ? row.providerNames : [],
    photoCount: Number(row.photoCount ?? 0),
    hasAudio: Boolean(row.hasAudio),
  }));
}

const SLOT_SORT_ORDER: Record<string, number> = {
  signage: 0,
  counter: 1,
  extra: 2,
};

export async function getAdminVisitDetail(
  id: string,
  options?: { includeOutletHistory?: boolean },
): Promise<AdminVisitDetail | null> {
  if (!uuidSchema.safeParse(id).success) {
    return null;
  }

  const db = getDb();
  const [row] = await db
    .select({
      id: visits.id,
      createdAt: visits.createdAt,
      clientCreatedAt: visits.clientCreatedAt,
      gpsStatus: visits.gpsStatus,
      distanceM: visits.distanceM,
      reviewStatus: visits.reviewStatus,
      salesTotal: visits.salesTotal,
      salesInstallment: visits.salesInstallment,
      installmentStatus: visits.installmentStatus,
      salesSource: visits.salesSource,
      isMultibrand: visits.isMultibrand,
      customBrandsText: visits.customBrandsText,
      customProvidersText: visits.customProvidersText,
      notes: visits.notes,
      audioLink: visits.audioLink,
      audioConsent: visits.audioConsent,
      audioConsentAt: visits.audioConsentAt,
      agentLat: sql<
        number | null
      >`CASE WHEN ${visits.agentLocation} IS NOT NULL THEN ST_Y(${visits.agentLocation}) ELSE NULL END`,
      agentLng: sql<
        number | null
      >`CASE WHEN ${visits.agentLocation} IS NOT NULL THEN ST_X(${visits.agentLocation}) ELSE NULL END`,
      agentAccuracyM: visits.agentAccuracyM,
      gpsCapturedAt: visits.gpsCapturedAt,
      outletId: outlets.id,
      outletName: outlets.storeName,
      mallId: outlets.mallId,
      mallName: outlets.mallName,
      address: outlets.address,
      floor: outlets.floor,
      unitNo: outlets.unitNo,
      gmapsUrl: outlets.gmapsUrl,
      outletLocationSource: outlets.locationSource,
      lat: sql<number>`ST_Y(${outlets.location})`,
      lng: sql<number>`ST_X(${outlets.location})`,
      cityId: cities.id,
      cityName: cities.nameI18n,
      countryTimezone: countries.timezone,
      agentFirstName: users.firstName,
      agentLastName: users.lastName,
      agentUsername: users.username,
    })
    .from(visits)
    .innerJoin(outlets, eq(visits.outletId, outlets.id))
    .innerJoin(cities, eq(visits.cityId, cities.id))
    .innerJoin(countries, eq(cities.countryId, countries.id))
    .innerJoin(users, eq(visits.agentId, users.id))
    .where(eq(visits.id, id))
    .limit(1);

  if (!row) {
    return null;
  }

  const [brandRows, providerRows, mediaRows, outletVisitRows] = await Promise.all([
    db
      .select({ name: brands.name })
      .from(visitBrands)
      .innerJoin(brands, eq(brands.id, visitBrands.brandId))
      .where(eq(visitBrands.visitId, id))
      .orderBy(asc(brands.sortOrder), asc(brands.name)),
    db
      .select({ name: installmentProviders.name, type: installmentProviders.type })
      .from(visitProviders)
      .innerJoin(installmentProviders, eq(installmentProviders.id, visitProviders.providerId))
      .where(eq(visitProviders.visitId, id))
      .orderBy(asc(installmentProviders.sortOrder), asc(installmentProviders.name)),
    db
      .select({
        id: media.id,
        kind: media.kind,
        photoSlot: media.photoSlot,
        durationSec: media.durationSec,
        consentLogged: media.consentLogged,
      })
      .from(media)
      .where(eq(media.visitId, id))
      .orderBy(asc(media.createdAt)),
    options?.includeOutletHistory === false
      ? Promise.resolve([])
      : db
          .select({
            id: visits.id,
            createdAt: visits.createdAt,
            salesTotal: visits.salesTotal,
            salesInstallment: visits.salesInstallment,
            reviewStatus: visits.reviewStatus,
            agentFirstName: users.firstName,
            agentLastName: users.lastName,
          })
          .from(visits)
          .innerJoin(users, eq(visits.agentId, users.id))
          .where(eq(visits.outletId, row.outletId))
          .orderBy(desc(visits.createdAt))
          .limit(25),
  ]);

  const photos = mediaRows
    .filter((item) => item.kind === "photo")
    .sort((a, b) => {
      const orderA = a.photoSlot ? (SLOT_SORT_ORDER[a.photoSlot] ?? 9) : 9;
      const orderB = b.photoSlot ? (SLOT_SORT_ORDER[b.photoSlot] ?? 9) : 9;
      return orderA - orderB;
    })
    .map((item) => ({
      id: item.id,
      photoSlot: (item.photoSlot as VisitPhotoSlot | null) ?? null,
    }));
  const audioRow = mediaRows.find((item) => item.kind === "audio") ?? null;

  return {
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    clientCreatedAt: row.clientCreatedAt.toISOString(),
    gpsStatus: row.gpsStatus,
    distanceM: row.distanceM,
    reviewStatus: row.reviewStatus,
    salesTotal: row.salesTotal,
    salesInstallment: row.salesInstallment,
    installmentStatus: row.installmentStatus,
    salesSource: row.salesSource,
    isMultibrand: row.isMultibrand,
    customBrandsText: row.customBrandsText,
    customProvidersText: row.customProvidersText,
    notes: row.notes,
    audioLink: row.audioLink,
    audioConsent: row.audioConsent || Boolean(audioRow?.consentLogged),
    audioConsentAt: row.audioConsentAt ? row.audioConsentAt.toISOString() : null,
    agentLat: row.agentLat === null ? null : Number(row.agentLat),
    agentLng: row.agentLng === null ? null : Number(row.agentLng),
    agentAccuracyM: row.agentAccuracyM === null ? null : Number(row.agentAccuracyM),
    gpsCapturedAt: row.gpsCapturedAt ? row.gpsCapturedAt.toISOString() : null,
    outletId: row.outletId,
    outletName: row.outletName,
    outletLocationSource: row.outletLocationSource,
    outletVisits: outletVisitRows.map((item) => ({
      id: item.id,
      createdAt: item.createdAt.toISOString(),
      agentName: formatAgentName(item.agentFirstName, item.agentLastName),
      salesTotal: item.salesTotal,
      salesInstallment: item.salesInstallment,
      reviewStatus: item.reviewStatus,
    })),
    mallId: row.mallId,
    mallName: row.mallName,
    address: row.address,
    floor: row.floor,
    unitNo: row.unitNo,
    gmapsUrl: row.gmapsUrl,
    lat: Number(row.lat),
    lng: Number(row.lng),
    cityId: row.cityId,
    cityName: row.cityName,
    countryTimezone: row.countryTimezone,
    agentName: formatAgentName(row.agentFirstName, row.agentLastName),
    agentUsername: row.agentUsername,
    brandNames: brandRows.map((item) => item.name),
    providers: providerRows,
    photos,
    photoCount: photos.length,
    audio: audioRow
      ? {
          id: audioRow.id,
          durationSec: audioRow.durationSec === null ? null : Number(audioRow.durationSec),
          consentLogged: audioRow.consentLogged,
        }
      : null,
    hasAudio: Boolean(audioRow || row.audioLink),
  };
}

export async function listAdminFilterOptions(): Promise<AdminFilterOptions> {
  const db = getDb();
  const [cityRows, mallRows, brandRows, providerRows, agentRows] = await Promise.all([
    db
      .select({
        id: cities.id,
        nameI18n: cities.nameI18n,
        centerLat: cities.centerLat,
        centerLng: cities.centerLng,
        defaultZoom: cities.defaultZoom,
      })
      .from(cities)
      .innerJoin(countries, eq(cities.countryId, countries.id))
      .where(
        and(
          eq(cities.isActive, true),
          isNull(cities.archivedAt),
          eq(countries.isActive, true),
          isNull(countries.archivedAt),
        ),
      )
      .orderBy(asc(countries.isoCode), asc(cities.slug)),
    db
      .select({
        id: malls.id,
        cityId: malls.cityId,
        name: malls.name,
      })
      .from(malls)
      .innerJoin(cities, eq(malls.cityId, cities.id))
      .innerJoin(countries, eq(cities.countryId, countries.id))
      .where(
        and(
          eq(cities.isActive, true),
          isNull(cities.archivedAt),
          eq(countries.isActive, true),
          isNull(countries.archivedAt),
        ),
      )
      .orderBy(asc(malls.name)),
    db
      .select({ slug: brands.slug, name: brands.name })
      .from(brands)
      .where(eq(brands.isActive, true))
      .orderBy(asc(brands.sortOrder), asc(brands.name)),
    db
      .select({ slug: installmentProviders.slug, name: installmentProviders.name })
      .from(installmentProviders)
      .where(eq(installmentProviders.isActive, true))
      .orderBy(asc(installmentProviders.sortOrder), asc(installmentProviders.name)),
    db
      .select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        username: users.username,
      })
      .from(users)
      .orderBy(asc(users.firstName), asc(users.lastName)),
  ]);

  const seenProviders = new Set<string>();
  const uniqueProviders: Array<{ slug: string; name: string }> = [];
  for (const item of providerRows) {
    if (seenProviders.has(item.slug)) continue;
    seenProviders.add(item.slug);
    uniqueProviders.push(item);
  }

  return {
    cities: cityRows,
    malls: mallRows,
    brands: brandRows,
    providers: uniqueProviders,
    agents: agentRows.map((item) => ({
      id: item.id,
      name: formatAgentName(item.firstName, item.lastName),
      username: item.username,
    })),
  };
}
