import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  doublePrecision,
  geometry,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export interface LocalizedName {
  en: string;
  id?: string;
  ru?: string;
}

export const userRoleEnum = pgEnum("user_role", ["agent", "admin"]);
export const userStatusEnum = pgEnum("user_status", ["active", "blocked"]);
export const installmentProviderTypeEnum = pgEnum("installment_provider_type", [
  "bnpl",
  "multifinance",
  "oem",
  "bank_card",
  "other",
]);
export const installmentStatusEnum = pgEnum("installment_status", ["yes", "no", "unknown"]);
export const salesSourceEnum = pgEnum("sales_source", ["pos", "owner", "staff", "estimate"]);
export const gpsStatusEnum = pgEnum("gps_status", ["near", "far", "weak", "none"]);
export const reviewStatusEnum = pgEnum("review_status", ["new", "verified", "flagged"]);
export const mediaKindEnum = pgEnum("media_kind", ["photo", "audio"]);
export const mediaStatusEnum = pgEnum("media_status", ["pending", "attached"]);
export const photoSlotEnum = pgEnum("photo_slot", ["signage", "counter", "extra"]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  telegramId: bigint("telegram_id", { mode: "number" }).notNull().unique(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name"),
  username: text("username"),
  photoUrl: text("photo_url"),
  role: userRoleEnum("role").notNull().default("agent"),
  status: userStatusEnum("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("sessions_user_id_idx").on(table.userId),
    index("sessions_expires_at_idx").on(table.expiresAt),
  ],
);

export const countries = pgTable("countries", {
  id: uuid("id").defaultRandom().primaryKey(),
  isoCode: text("iso_code").notNull().unique(),
  nameI18n: jsonb("name_i18n").$type<LocalizedName>().notNull(),
  currency: text("currency").notNull(),
  defaultLocale: text("default_locale").notNull().default("en"),
  timezone: text("timezone").notNull().default("Asia/Jakarta"),
  centerLat: doublePrecision("center_lat").notNull(),
  centerLng: doublePrecision("center_lng").notNull(),
  defaultZoom: smallint("default_zoom").notNull().default(5),
  isActive: boolean("is_active").notNull().default(true),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cities = pgTable(
  "cities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    countryId: uuid("country_id")
      .notNull()
      .references(() => countries.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    nameI18n: jsonb("name_i18n").$type<LocalizedName>().notNull(),
    centerLat: doublePrecision("center_lat").notNull(),
    centerLng: doublePrecision("center_lng").notNull(),
    bboxSouth: doublePrecision("bbox_south"),
    bboxNorth: doublePrecision("bbox_north"),
    bboxWest: doublePrecision("bbox_west"),
    bboxEast: doublePrecision("bbox_east"),
    defaultZoom: smallint("default_zoom").notNull().default(12),
    isActive: boolean("is_active").notNull().default(true),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("cities_country_id_idx").on(table.countryId),
    uniqueIndex("cities_country_id_slug_uidx").on(table.countryId, table.slug),
  ],
);

export const brands = pgTable("brands", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const installmentProviders = pgTable(
  "installment_providers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    countryId: uuid("country_id")
      .notNull()
      .references(() => countries.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    type: installmentProviderTypeEnum("type").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("installment_providers_country_id_slug_uidx").on(table.countryId, table.slug),
  ],
);

export const malls = pgTable(
  "malls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cityId: uuid("city_id")
      .notNull()
      .references(() => cities.id, { onDelete: "restrict" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    address: text("address"),
    location: geometry("location", { type: "point", mode: "xy", srid: 4326 }).notNull(),
    osmId: text("osm_id"),
    source: text("source").notNull().default("seed"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("malls_city_id_idx").on(table.cityId),
    uniqueIndex("malls_city_id_slug_uidx").on(table.cityId, table.slug),
    index("malls_location_gix").using("gist", table.location),
  ],
);

export const outlets = pgTable(
  "outlets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cityId: uuid("city_id")
      .notNull()
      .references(() => cities.id, { onDelete: "restrict" }),
    mallId: uuid("mall_id").references(() => malls.id, { onDelete: "set null" }),
    seedKey: text("seed_key").unique(),
    osmId: text("osm_id"),
    storeName: text("store_name").notNull(),
    mallName: text("mall_name"),
    floor: text("floor"),
    unitNo: text("unit_no"),
    address: text("address"),
    location: geometry("location", { type: "point", mode: "xy", srid: 4326 }).notNull(),
    gmapsUrl: text("gmaps_url"),
    locationSource: text("location_source").notNull().default("seed"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("outlets_city_id_idx").on(table.cityId),
    index("outlets_mall_id_idx").on(table.mallId),
    index("outlets_location_gix").using("gist", table.location),
  ],
);

export const visits = pgTable(
  "visits",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientSubmissionId: uuid("client_submission_id").notNull().unique(),
    outletId: uuid("outlet_id")
      .notNull()
      .references(() => outlets.id, { onDelete: "restrict" }),
    cityId: uuid("city_id")
      .notNull()
      .references(() => cities.id, { onDelete: "restrict" }),
    agentId: uuid("agent_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    isMultibrand: boolean("is_multibrand").notNull().default(false),
    customBrandsText: text("custom_brands_text"),
    salesTotal: integer("sales_total").notNull(),
    salesInstallment: integer("sales_installment").notNull(),
    installmentStatus: installmentStatusEnum("installment_status").notNull(),
    salesSource: salesSourceEnum("sales_source").notNull().default("estimate"),
    customProvidersText: text("custom_providers_text"),
    notes: text("notes"),
    audioLink: text("audio_link"),
    audioConsent: boolean("audio_consent").notNull().default(false),
    audioConsentAt: timestamp("audio_consent_at", { withTimezone: true }),
    agentLocation: geometry("agent_location", { type: "point", mode: "xy", srid: 4326 }),
    agentAccuracyM: real("agent_accuracy_m"),
    gpsCapturedAt: timestamp("gps_captured_at", { withTimezone: true }),
    distanceM: integer("distance_m"),
    gpsStatus: gpsStatusEnum("gps_status").notNull().default("none"),
    reviewStatus: reviewStatusEnum("review_status").notNull().default("new"),
    clientCreatedAt: timestamp("client_created_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("visits_outlet_id_idx").on(table.outletId),
    index("visits_city_id_idx").on(table.cityId),
    index("visits_agent_id_idx").on(table.agentId),
    index("visits_created_at_idx").on(table.createdAt.desc()),
    check("visits_sales_total_nonneg", sql`${table.salesTotal} >= 0`),
    check("visits_sales_installment_nonneg", sql`${table.salesInstallment} >= 0`),
    check(
      "visits_sales_installment_lte_total",
      sql`${table.salesInstallment} <= ${table.salesTotal}`,
    ),
  ],
);

export const visitBrands = pgTable(
  "visit_brands",
  {
    visitId: uuid("visit_id")
      .notNull()
      .references(() => visits.id, { onDelete: "cascade" }),
    brandId: uuid("brand_id")
      .notNull()
      .references(() => brands.id, { onDelete: "restrict" }),
  },
  (table) => [primaryKey({ columns: [table.visitId, table.brandId] })],
);

export const visitProviders = pgTable(
  "visit_providers",
  {
    visitId: uuid("visit_id")
      .notNull()
      .references(() => visits.id, { onDelete: "cascade" }),
    providerId: uuid("provider_id")
      .notNull()
      .references(() => installmentProviders.id, { onDelete: "restrict" }),
  },
  (table) => [primaryKey({ columns: [table.visitId, table.providerId] })],
);

export const media = pgTable(
  "media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kind: mediaKindEnum("kind").notNull(),
    photoSlot: photoSlotEnum("photo_slot"),
    status: mediaStatusEnum("status").notNull().default("pending"),
    storagePath: text("storage_path").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    durationSec: real("duration_sec"),
    visitId: uuid("visit_id").references(() => visits.id, { onDelete: "cascade" }),
    uploadedBy: uuid("uploaded_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    consentLogged: boolean("consent_logged").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("media_visit_id_idx").on(table.visitId),
    index("media_uploaded_by_idx").on(table.uploadedBy),
  ],
);
