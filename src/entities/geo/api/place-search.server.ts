import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { cities, countries, getDb, malls, outlets, visits } from "@/shared/db";
import { haversineMeters, parseGoogleMapsCoordinates } from "@/shared/lib";
import { slugifyCityName } from "../model/schemas";
import type {
  CitySearchCandidate,
  MallOption,
  PlaceSearchCandidate,
  ReverseLookupResult,
} from "../model/types";
import { listMallsForCity } from "./geo.server";

const USER_AGENT = "OutletScout/2.0 (https://scout.renat.site)";
const FETCH_TIMEOUT_MS = 4500;
const DISCOVERY_TIMEOUT_MS = 7500;
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs = CACHE_TTL_MS): void {
  if (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = memoryCache.keys().next().value;
    if (firstKey !== undefined) memoryCache.delete(firstKey);
  }
  memoryCache.set(key, { expiresAt: Date.now() + ttlMs, value });
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    osm_type?: string;
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    countrycode?: string;
  };
}

interface NominatimItem {
  osm_type?: string;
  osm_id?: number;
  lat?: string;
  lon?: string;
  name?: string;
  display_name?: string;
  category?: string;
  type?: string;
  addresstype?: string;
  boundingbox?: [string, string, string, string];
  namedetails?: Record<string, string | undefined>;
  address?: Record<string, string | undefined>;
}

const EXCLUDED_OSM_VALUES = new Set([
  "bus_stop",
  "bus_station",
  "platform",
  "station",
  "halt",
  "tram_stop",
  "footway",
  "path",
  "cycleway",
  "service",
  "motorway",
  "trunk",
  "primary",
  "secondary",
  "tertiary",
  "residential",
  "traffic_signals",
  "crossing",
  "parking",
  "fuel",
]);

const MALL_OSM_VALUES = new Set([
  "mall",
  "marketplace",
  "department_store",
  "shopping_centre",
  "retail",
  "commercial",
]);

function buildPhotonAddress(props: NonNullable<PhotonFeature["properties"]>): string | null {
  const streetPart = [props.street, props.housenumber].filter(Boolean).join(" ");
  const parts = [streetPart || null, props.district || null, props.city || null].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

function buildNominatimAddress(item: NominatimItem): string | null {
  const addr = item.address;
  if (!addr) {
    return item.display_name ? item.display_name.split(",").slice(1, 4).join(",").trim() : null;
  }
  const road = [addr.road, addr.house_number].filter(Boolean).join(" ");
  const parts = [
    road || null,
    addr.suburb || addr.neighbourhood || addr.city_district || null,
    addr.city || addr.town || addr.municipality || null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

function computeCityBbox(city: {
  centerLat: number;
  centerLng: number;
  bboxSouth: number | null;
  bboxNorth: number | null;
  bboxWest: number | null;
  bboxEast: number | null;
}) {
  const delta = 0.16;
  return {
    south: city.bboxSouth ?? city.centerLat - delta,
    north: city.bboxNorth ?? city.centerLat + delta,
    west: city.bboxWest ?? city.centerLng - delta,
    east: city.bboxEast ?? city.centerLng + delta,
  };
}

function isMallLikeFeature(name: string, osmKey?: string, osmValue?: string): boolean {
  if (osmValue && MALL_OSM_VALUES.has(osmValue)) return true;
  if (osmKey === "shop" && osmValue === "mall") return true;
  return /\b(mall|mal|itc|plaza|square|center|centre|trade\s*center|pasar|grosir|тц|молл|рынок)\b/i.test(
    name,
  );
}

async function fetchJsonSafe<T>(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<T | null> {
  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function searchExternalCities(params: {
  query: string;
  countryIso?: string;
}): Promise<CitySearchCandidate[]> {
  const trimmed = params.query.trim();
  if (trimmed.length < 2) return [];

  const iso = params.countryIso?.trim().toLowerCase();
  const cacheKey = `cities:${iso ?? "*"}:${trimmed.toLowerCase()}`;
  const cached = getCached<CitySearchCandidate[]>(cacheKey);
  if (cached) return cached;

  const qs = new URLSearchParams({
    q: trimmed,
    format: "jsonv2",
    addressdetails: "1",
    namedetails: "1",
    featuretype: "settlement",
    limit: "8",
  });
  if (iso && /^[a-z]{2}$/.test(iso)) {
    qs.set("countrycodes", iso);
  }

  const rows =
    (await fetchJsonSafe<NominatimItem[]>(
      `https://nominatim.openstreetmap.org/search?${qs.toString()}`,
    )) ?? [];

  const seenSlugs = new Set<string>();
  const results: CitySearchCandidate[] = [];

  for (const row of rows) {
    const lat = Number(row.lat);
    const lng = Number(row.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const rawBaseName =
      row.namedetails?.["name:en"] ||
      row.name ||
      row.address?.city ||
      row.address?.town ||
      row.display_name?.split(",")[0] ||
      "";
    const nameEn = rawBaseName.replace(/^(City of|Kota|Kabupaten)\s+/i, "").trim();
    if (!nameEn) continue;

    const slug = slugifyCityName(nameEn);
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const nameId =
      row.namedetails?.["name:id"]?.replace(/^Kota\s+/i, "").trim() || row.name?.trim() || nameEn;
    const nameRu = row.namedetails?.["name:ru"]?.trim() || nameEn;

    const bb = row.boundingbox;
    const south = bb?.[0] ? Number(bb[0]) : lat - 0.14;
    const north = bb?.[1] ? Number(bb[1]) : lat + 0.14;
    const west = bb?.[2] ? Number(bb[2]) : lng - 0.14;
    const east = bb?.[3] ? Number(bb[3]) : lng + 0.14;

    results.push({
      osmId: `${row.osm_type ?? "n"}:${row.osm_id ?? slug}`,
      nameEn,
      nameId,
      nameRu,
      displayName: row.display_name ?? nameEn,
      slug,
      centerLat: lat,
      centerLng: lng,
      bboxSouth: Number.isFinite(south) ? south : lat - 0.14,
      bboxNorth: Number.isFinite(north) ? north : lat + 0.14,
      bboxWest: Number.isFinite(west) ? west : lng - 0.14,
      bboxEast: Number.isFinite(east) ? east : lng + 0.14,
      defaultZoom: 12,
    });
  }

  setCached(cacheKey, results);
  return results;
}

export async function searchPlacesForCity(params: {
  cityId: string;
  query: string;
  kind: "mall" | "store" | "any";
  limit?: number;
}): Promise<PlaceSearchCandidate[]> {
  const limit = Math.min(Math.max(params.limit ?? 12, 3), 25);
  const q = params.query.trim();
  const qLower = q.toLowerCase();

  const db = getDb();
  const [city] = await db
    .select({
      id: cities.id,
      nameI18n: cities.nameI18n,
      centerLat: cities.centerLat,
      centerLng: cities.centerLng,
      bboxSouth: cities.bboxSouth,
      bboxNorth: cities.bboxNorth,
      bboxWest: cities.bboxWest,
      bboxEast: cities.bboxEast,
      countryIso: countries.isoCode,
    })
    .from(cities)
    .innerJoin(countries, eq(cities.countryId, countries.id))
    .where(eq(cities.id, params.cityId))
    .limit(1);

  if (!city) return [];

  const results: PlaceSearchCandidate[] = [];

  if (params.kind === "mall" || params.kind === "any") {
    const cityMalls = await listMallsForCity(city.id);
    const matchingMalls = qLower
      ? cityMalls.filter(
          (item) =>
            item.name.toLowerCase().includes(qLower) ||
            (item.address?.toLowerCase().includes(qLower) ?? false),
        )
      : cityMalls;
    for (const mall of matchingMalls.slice(0, limit)) {
      results.push({
        source: "db_mall",
        kind: "mall",
        existingId: mall.id,
        name: mall.name,
        address: mall.address,
        lat: mall.lat,
        lng: mall.lng,
      });
    }
  }

  if (params.kind === "store" || params.kind === "any") {
    const outletRows = await db
      .select({
        id: outlets.id,
        mallId: outlets.mallId,
        storeName: outlets.storeName,
        mallName: outlets.mallName,
        floor: outlets.floor,
        unitNo: outlets.unitNo,
        address: outlets.address,
        visited: inArray(outlets.id, db.select({ id: visits.outletId }).from(visits)).mapWith(
          Boolean,
        ),
        lat: sql<number>`ST_Y(${outlets.location})`,
        lng: sql<number>`ST_X(${outlets.location})`,
      })
      .from(outlets)
      .where(eq(outlets.cityId, city.id));

    const matchingOutlets = qLower
      ? outletRows.filter(
          (item) =>
            item.storeName.toLowerCase().includes(qLower) ||
            (item.mallName?.toLowerCase().includes(qLower) ?? false) ||
            (item.address?.toLowerCase().includes(qLower) ?? false) ||
            (item.unitNo?.toLowerCase().includes(qLower) ?? false),
        )
      : outletRows;

    for (const outlet of matchingOutlets.slice(0, limit)) {
      results.push({
        source: "db_outlet",
        kind: "store",
        existingId: outlet.id,
        name: outlet.storeName,
        address: outlet.address,
        mallId: outlet.mallId,
        mallName: outlet.mallName,
        floor: outlet.floor,
        unitNo: outlet.unitNo,
        visited: outlet.visited,
        lat: Number(outlet.lat),
        lng: Number(outlet.lng),
      });
    }
  }

  if (q.length < 2) {
    return results.slice(0, limit);
  }

  // Silent coordinate support if an operator pastes "lat, lng" into search.
  const directCoords = parseGoogleMapsCoordinates(q);
  if (directCoords) {
    const rev = await reverseLookupPlace({
      lat: directCoords.lat,
      lng: directCoords.lng,
      cityId: city.id,
    });
    results.unshift({
      source: "osm",
      kind: params.kind === "mall" ? "mall" : "store",
      name: rev.placeName ?? `${directCoords.lat.toFixed(5)}, ${directCoords.lng.toFixed(5)}`,
      address: rev.address,
      lat: directCoords.lat,
      lng: directCoords.lng,
    });
    return results.slice(0, limit);
  }

  const bbox = computeCityBbox(city);
  const cacheKey = `places:${city.id}:${params.kind}:${qLower}`;
  let external = getCached<PlaceSearchCandidate[]>(cacheKey);

  if (!external) {
    external = [];
    const photonQs = new URLSearchParams({
      q: `${q} ${city.nameI18n.en}`,
      lat: String(city.centerLat),
      lon: String(city.centerLng),
      bbox: `${bbox.west},${bbox.south},${bbox.east},${bbox.north}`,
      limit: "12",
    });

    const photon = await fetchJsonSafe<{ features?: PhotonFeature[] }>(
      `https://photon.komoot.io/api/?${photonQs.toString()}`,
    );

    if (photon?.features && photon.features.length > 0) {
      for (const feature of photon.features) {
        const props = feature.properties;
        const coords = feature.geometry?.coordinates;
        if (!props?.name || !coords) continue;
        if (props.osm_value && EXCLUDED_OSM_VALUES.has(props.osm_value)) continue;
        const [lng, lat] = coords;
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const isMall = isMallLikeFeature(props.name, props.osm_key, props.osm_value);
        if (params.kind === "mall" && !isMall && props.osm_key === "highway") continue;

        external.push({
          source: "osm",
          kind: params.kind === "mall" || isMall ? "mall" : "store",
          osmId: props.osm_id ? `${props.osm_type ?? "N"}${props.osm_id}` : undefined,
          name: props.name.trim(),
          address: buildPhotonAddress(props),
          lat,
          lng,
        });
      }
    } else {
      // Fallback to Nominatim bounded viewbox search if Photon is unavailable or empty.
      const nomQs = new URLSearchParams({
        q,
        format: "jsonv2",
        addressdetails: "1",
        viewbox: `${bbox.west},${bbox.north},${bbox.east},${bbox.south}`,
        bounded: "1",
        limit: "10",
      });
      const nomRows =
        (await fetchJsonSafe<NominatimItem[]>(
          `https://nominatim.openstreetmap.org/search?${nomQs.toString()}`,
        )) ?? [];
      for (const item of nomRows) {
        if (item.type && EXCLUDED_OSM_VALUES.has(item.type)) continue;
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        const name = item.name?.trim() || item.display_name?.split(",")[0]?.trim();
        if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        const isMall = isMallLikeFeature(name, item.category, item.type);
        external.push({
          source: "osm",
          kind: params.kind === "mall" || isMall ? "mall" : "store",
          osmId: item.osm_id ? `${item.osm_type ?? "n"}:${item.osm_id}` : undefined,
          name,
          address: buildNominatimAddress(item),
          lat,
          lng,
        });
      }
    }

    setCached(cacheKey, external);
  }

  for (const candidate of external) {
    const duplicateInResults = results.some(
      (existing) =>
        existing.name.trim().toLowerCase() === candidate.name.trim().toLowerCase() &&
        haversineMeters(existing, candidate) <= 150,
    );
    if (!duplicateInResults) {
      results.push(candidate);
    }
  }

  return results.slice(0, limit);
}

export async function reverseLookupPlace(params: {
  lat: number;
  lng: number;
  cityId?: string;
}): Promise<ReverseLookupResult> {
  let nearestMall: MallOption | null = null;
  let nearestMallDistanceM: number | null = null;
  let nearestOutletId: string | null = null;

  if (params.cityId) {
    const cityMalls = await listMallsForCity(params.cityId);
    for (const mall of cityMalls) {
      const dist = haversineMeters({ lat: params.lat, lng: params.lng }, mall);
      if (dist <= 260 && (nearestMallDistanceM === null || dist < nearestMallDistanceM)) {
        nearestMall = mall;
        nearestMallDistanceM = dist;
      }
    }

    const db = getDb();
    const outletRows = await db
      .select({
        id: outlets.id,
        lat: sql<number>`ST_Y(${outlets.location})`,
        lng: sql<number>`ST_X(${outlets.location})`,
      })
      .from(outlets)
      .where(eq(outlets.cityId, params.cityId));

    let bestOutletDist = 80;
    for (const row of outletRows) {
      const dist = haversineMeters(
        { lat: params.lat, lng: params.lng },
        { lat: Number(row.lat), lng: Number(row.lng) },
      );
      if (dist <= bestOutletDist) {
        bestOutletDist = dist;
        nearestOutletId = row.id;
      }
    }
  }

  const cacheKey = `rev:${params.lat.toFixed(4)}:${params.lng.toFixed(4)}`;
  let external = getCached<{ placeName: string | null; address: string | null }>(cacheKey);

  if (!external) {
    const photon = await fetchJsonSafe<{ features?: PhotonFeature[] }>(
      `https://photon.komoot.io/reverse?lat=${params.lat}&lon=${params.lng}&limit=5`,
    );
    let placeName: string | null = null;
    let address: string | null = null;

    if (photon?.features?.length) {
      // Prefer named commercial/mall/shop feature first, then street address.
      const commercial = photon.features.find(
        (f) =>
          f.properties?.name &&
          f.properties.osm_key !== "highway" &&
          !EXCLUDED_OSM_VALUES.has(f.properties.osm_value ?? ""),
      );
      const chosen = commercial ?? photon.features[0];
      if (chosen?.properties) {
        placeName =
          chosen.properties.osm_key !== "highway" ? (chosen.properties.name?.trim() ?? null) : null;
        address =
          buildPhotonAddress(chosen.properties) ??
          (chosen.properties.osm_key === "highway" ? (chosen.properties.name ?? null) : null);
      }
    }

    external = { placeName, address };
    setCached(cacheKey, external);
  }

  return {
    nearestMall,
    nearestMallDistanceM,
    nearestOutletId,
    placeName: nearestMall?.name ?? external.placeName,
    address: nearestMall?.address ?? external.address,
  };
}

export async function discoverCityPlaces(cityId: string): Promise<{
  mallsAdded: number;
  outletsAdded: number;
}> {
  const db = getDb();
  const [city] = await db
    .select({
      id: cities.id,
      centerLat: cities.centerLat,
      centerLng: cities.centerLng,
      bboxSouth: cities.bboxSouth,
      bboxNorth: cities.bboxNorth,
      bboxWest: cities.bboxWest,
      bboxEast: cities.bboxEast,
    })
    .from(cities)
    .where(eq(cities.id, cityId))
    .limit(1);

  if (!city) {
    return { mallsAdded: 0, outletsAdded: 0 };
  }

  const bbox = computeCityBbox(city);
  const viewbox = `${bbox.west},${bbox.north},${bbox.east},${bbox.south}`;

  const buildNomUrl = (tagQuery: string, limit: number) => {
    const qs = new URLSearchParams({
      q: tagQuery,
      viewbox,
      bounded: "1",
      format: "jsonv2",
      addressdetails: "1",
      limit: String(limit),
    });
    return `https://nominatim.openstreetmap.org/search?${qs.toString()}`;
  };

  const mallRows =
    (await fetchJsonSafe<NominatimItem[]>(buildNomUrl("[shop=mall]", 35), DISCOVERY_TIMEOUT_MS)) ??
    [];
  // Respect Nominatim fair-use spacing before second query.
  await new Promise((resolve) => setTimeout(resolve, 650));
  const phoneRows =
    (await fetchJsonSafe<NominatimItem[]>(
      buildNomUrl("[shop=mobile_phone]", 35),
      DISCOVERY_TIMEOUT_MS,
    )) ?? [];

  const existingMalls = await listMallsForCity(city.id);
  const knownMalls = [...existingMalls];
  let mallsAdded = 0;

  for (const item of mallRows) {
    const name = item.name?.trim();
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const baseSlug = slugifyCityName(name);
    if (!baseSlug) continue;

    const alreadyExists = knownMalls.some(
      (m) =>
        m.slug === baseSlug ||
        m.name.trim().toLowerCase() === name.toLowerCase() ||
        haversineMeters(m, { lat, lng }) <= 110,
    );
    if (alreadyExists) continue;

    const address = buildNominatimAddress(item);
    const osmId = item.osm_id ? `${item.osm_type ?? "w"}:${item.osm_id}` : null;

    const [inserted] = await db
      .insert(malls)
      .values({
        cityId: city.id,
        slug: baseSlug,
        name: name.slice(0, 120),
        address: address ? address.slice(0, 200) : null,
        location: { x: lng, y: lat },
        osmId,
        source: "auto_discovery",
      })
      .onConflictDoNothing({ target: [malls.cityId, malls.slug] })
      .returning({ id: malls.id });

    if (inserted) {
      mallsAdded += 1;
      knownMalls.push({
        id: inserted.id,
        cityId: city.id,
        slug: baseSlug,
        name,
        address,
        lat,
        lng,
        outletCount: 0,
      });
    }
  }

  const existingOutlets = await db
    .select({
      id: outlets.id,
      storeName: outlets.storeName,
      osmId: outlets.osmId,
      lat: sql<number>`ST_Y(${outlets.location})`,
      lng: sql<number>`ST_X(${outlets.location})`,
    })
    .from(outlets)
    .where(eq(outlets.cityId, city.id));

  const knownOutlets = existingOutlets.map((o) => ({
    storeName: o.storeName,
    osmId: o.osmId,
    lat: Number(o.lat),
    lng: Number(o.lng),
  }));

  let outletsAdded = 0;

  for (const item of phoneRows) {
    const name = item.name?.trim();
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const osmId = item.osm_id ? `${item.osm_type ?? "n"}:${item.osm_id}` : null;
    const duplicate = knownOutlets.some(
      (o) =>
        (osmId && o.osmId === osmId) ||
        (o.storeName.trim().toLowerCase() === name.toLowerCase() &&
          haversineMeters(o, { lat, lng }) <= 90),
    );
    if (duplicate) continue;

    // Auto-attach to a Mall if the store sits inside / within 160m of one.
    let matchedMall: MallOption | null = null;
    let bestMallDist = 160;
    for (const mall of knownMalls) {
      const dist = haversineMeters(mall, { lat, lng });
      if (dist <= bestMallDist) {
        bestMallDist = dist;
        matchedMall = mall;
      }
    }

    const address = matchedMall?.address ?? buildNominatimAddress(item);

    const [created] = await db
      .insert(outlets)
      .values({
        cityId: city.id,
        mallId: matchedMall?.id ?? null,
        mallName: matchedMall?.name ?? null,
        osmId,
        storeName: name.slice(0, 120),
        address: address ? address.slice(0, 200) : null,
        location: { x: lng, y: lat },
        locationSource: "auto_discovery",
      })
      .returning({ id: outlets.id });

    if (created) {
      outletsAdded += 1;
      knownOutlets.push({ storeName: name, osmId, lat, lng });
    }
  }

  return { mallsAdded, outletsAdded };
}
