CREATE TYPE "public"."gps_status" AS ENUM('near', 'far', 'weak', 'none');--> statement-breakpoint
CREATE TYPE "public"."installment_status" AS ENUM('yes', 'no', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."media_kind" AS ENUM('photo', 'audio');--> statement-breakpoint
CREATE TYPE "public"."media_status" AS ENUM('pending', 'attached');--> statement-breakpoint
CREATE TYPE "public"."review_status" AS ENUM('new', 'verified', 'flagged');--> statement-breakpoint
CREATE TYPE "public"."sales_source" AS ENUM('pos', 'owner', 'staff', 'estimate');--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "media_kind" NOT NULL,
	"status" "media_status" DEFAULT 'pending' NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"duration_sec" real,
	"visit_id" uuid,
	"uploaded_by" uuid NOT NULL,
	"consent_logged" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "visit_brands" (
	"visit_id" uuid NOT NULL,
	"brand_id" uuid NOT NULL,
	CONSTRAINT "visit_brands_visit_id_brand_id_pk" PRIMARY KEY("visit_id","brand_id")
);
--> statement-breakpoint
CREATE TABLE "visit_providers" (
	"visit_id" uuid NOT NULL,
	"provider_id" uuid NOT NULL,
	CONSTRAINT "visit_providers_visit_id_provider_id_pk" PRIMARY KEY("visit_id","provider_id")
);
--> statement-breakpoint
CREATE TABLE "visits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_submission_id" uuid NOT NULL,
	"outlet_id" uuid NOT NULL,
	"city_id" uuid NOT NULL,
	"agent_id" uuid NOT NULL,
	"is_multibrand" boolean DEFAULT false NOT NULL,
	"custom_brands_text" text,
	"sales_total" integer NOT NULL,
	"sales_installment" integer NOT NULL,
	"installment_status" "installment_status" NOT NULL,
	"sales_source" "sales_source" DEFAULT 'estimate' NOT NULL,
	"custom_providers_text" text,
	"notes" text,
	"audio_link" text,
	"agent_location" geometry(point),
	"agent_accuracy_m" real,
	"gps_captured_at" timestamp with time zone,
	"distance_m" integer,
	"gps_status" "gps_status" DEFAULT 'none' NOT NULL,
	"review_status" "review_status" DEFAULT 'new' NOT NULL,
	"client_created_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "visits_client_submission_id_unique" UNIQUE("client_submission_id"),
	CONSTRAINT "visits_sales_total_nonneg" CHECK ("visits"."sales_total" >= 0),
	CONSTRAINT "visits_sales_installment_nonneg" CHECK ("visits"."sales_installment" >= 0),
	CONSTRAINT "visits_sales_installment_lte_total" CHECK ("visits"."sales_installment" <= "visits"."sales_total")
);
--> statement-breakpoint
ALTER TABLE "outlets" ADD COLUMN "created_by" uuid;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_brands" ADD CONSTRAINT "visit_brands_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_brands" ADD CONSTRAINT "visit_brands_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_providers" ADD CONSTRAINT "visit_providers_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_providers" ADD CONSTRAINT "visit_providers_provider_id_installment_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."installment_providers"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_outlet_id_outlets_id_fk" FOREIGN KEY ("outlet_id") REFERENCES "public"."outlets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visits" ADD CONSTRAINT "visits_agent_id_users_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "media_visit_id_idx" ON "media" USING btree ("visit_id");--> statement-breakpoint
CREATE INDEX "media_uploaded_by_idx" ON "media" USING btree ("uploaded_by");--> statement-breakpoint
CREATE INDEX "visits_outlet_id_idx" ON "visits" USING btree ("outlet_id");--> statement-breakpoint
CREATE INDEX "visits_city_id_idx" ON "visits" USING btree ("city_id");--> statement-breakpoint
CREATE INDEX "visits_agent_id_idx" ON "visits" USING btree ("agent_id");--> statement-breakpoint
CREATE INDEX "visits_created_at_idx" ON "visits" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;