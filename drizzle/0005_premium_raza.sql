ALTER TABLE "visits" ADD COLUMN "audio_consent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "visits" ADD COLUMN "audio_consent_at" timestamp with time zone;