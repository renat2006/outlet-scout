import "server-only";
import { randomUUID } from "node:crypto";
import { createReadStream, type ReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { getServerEnv } from "@/shared/config";

const SAFE_PATH_RE = /^\d{4}\/\d{2}\/[0-9a-f-]{36}\.[a-z0-9]{2,5}$/;

function getMediaRoot(): string {
  const configured = getServerEnv().MEDIA_DIR;
  return path.resolve(
    /*turbopackIgnore: true*/ configured ?? path.join(process.cwd(), ".data/media"),
  );
}

function resolveSafePath(storagePath: string): string {
  if (!SAFE_PATH_RE.test(storagePath)) {
    throw new Error("Invalid media storage path");
  }
  const root = getMediaRoot();
  const resolved = path.resolve(root, storagePath);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error("Media storage path escapes root");
  }
  return resolved;
}

export function generateStoragePath(extension: string, now = new Date()): string {
  const cleanExt = extension.replace(/[^a-z0-9]/gi, "").toLowerCase();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}/${month}/${randomUUID()}.${cleanExt}`;
}

export async function saveObject(
  storagePath: string,
  bytes: Uint8Array,
  _mimeType: string,
): Promise<void> {
  const target = resolveSafePath(storagePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
}

export async function statObject(storagePath: string): Promise<{ size: number } | null> {
  try {
    const info = await stat(/*turbopackIgnore: true*/ resolveSafePath(storagePath));
    if (!info.isFile()) return null;
    return { size: info.size };
  } catch {
    return null;
  }
}

export function openReadStream(
  storagePath: string,
  range?: { start: number; end: number },
): ReadStream {
  const target = resolveSafePath(storagePath);
  return range
    ? createReadStream(/*turbopackIgnore: true*/ target, { start: range.start, end: range.end })
    : createReadStream(/*turbopackIgnore: true*/ target);
}

export async function deleteObject(storagePath: string): Promise<void> {
  try {
    await rm(resolveSafePath(storagePath), { force: true });
  } catch {
    // Best-effort cleanup for aborted uploads.
  }
}
