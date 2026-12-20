CREATE TYPE "public"."photo_slot" AS ENUM('signage', 'counter', 'extra');--> statement-breakpoint
CREATE TABLE "malls" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"city_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"address" text,
	"location" geometry(point) NOT NULL,
	"osm_id" text,
	"source" text DEFAULT 'seed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "cities" ADD COLUMN "bbox_south" double precision;--> statement-breakpoint
ALTER TABLE "cities" ADD COLUMN "bbox_north" double precision;--> statement-breakpoint
ALTER TABLE "cities" ADD COLUMN "bbox_west" double precision;--> statement-breakpoint
ALTER TABLE "cities" ADD COLUMN "bbox_east" double precision;--> statement-breakpoint
ALTER TABLE "media" ADD COLUMN "photo_slot" "photo_slot";--> statement-breakpoint
ALTER TABLE "outlets" ADD COLUMN "mall_id" uuid;--> statement-breakpoint
ALTER TABLE "outlets" ADD COLUMN "osm_id" text;--> statement-breakpoint
ALTER TABLE "malls" ADD CONSTRAINT "malls_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "malls_city_id_idx" ON "malls" USING btree ("city_id");--> statement-breakpoint
CREATE UNIQUE INDEX "malls_city_id_slug_uidx" ON "malls" USING btree ("city_id","slug");--> statement-breakpoint
CREATE INDEX "malls_location_gix" ON "malls" USING gist ("location");--> statement-breakpoint
ALTER TABLE "outlets" ADD CONSTRAINT "outlets_mall_id_malls_id_fk" FOREIGN KEY ("mall_id") REFERENCES "public"."malls"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "outlets_mall_id_idx" ON "outlets" USING btree ("mall_id");