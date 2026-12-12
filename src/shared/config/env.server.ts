import "server-only";
import { z } from "zod";
import { parseAdminTelegramIds } from "./parse-admin-ids";

const optionalNonEmpty = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().min(1).optional(),
);

const serverEnvSchema = z.object({
  DATABASE_URL: optionalNonEmpty,
  MEDIA_DIR: optionalNonEmpty,
  TELEGRAM_BOT_TOKEN: optionalNonEmpty,
  TELEGRAM_BOT_USERNAME: optionalNonEmpty,
  ADMIN_TELEGRAM_IDS: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    z.string().url().default("http://localhost:3000"),
  ),
});

export interface ServerEnv {
  DATABASE_URL?: string;
  MEDIA_DIR?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_BOT_USERNAME?: string;
  ADMIN_TELEGRAM_IDS: Set<string>;
  NEXT_PUBLIC_APP_URL: string;
}

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;

  const parsed = serverEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    MEDIA_DIR: process.env.MEDIA_DIR,
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_BOT_USERNAME: process.env.TELEGRAM_BOT_USERNAME,
    ADMIN_TELEGRAM_IDS: process.env.ADMIN_TELEGRAM_IDS,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });

  cachedEnv = {
    DATABASE_URL: parsed.DATABASE_URL,
    MEDIA_DIR: parsed.MEDIA_DIR,
    TELEGRAM_BOT_TOKEN: parsed.TELEGRAM_BOT_TOKEN,
    TELEGRAM_BOT_USERNAME: parsed.TELEGRAM_BOT_USERNAME,
    ADMIN_TELEGRAM_IDS: parseAdminTelegramIds(parsed.ADMIN_TELEGRAM_IDS),
    NEXT_PUBLIC_APP_URL: parsed.NEXT_PUBLIC_APP_URL.replace(/\/+$/, ""),
  };

  return cachedEnv;
}
