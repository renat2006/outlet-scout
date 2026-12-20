import "server-only";
import { and, eq, lt } from "drizzle-orm";
import { getDb, media } from "@/shared/db";
import {
  deleteObject,
  detectAudioMime,
  detectImageMime,
  extensionForImageMime,
  generateStoragePath,
  normalizeAudioMime,
  saveObject,
} from "@/shared/storage";

export type PhotoSlot = "signage" | "counter" | "extra";

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const PENDING_MEDIA_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type UploadMediaResult =
  | { ok: true; id: string; kind: "photo" | "audio"; photoSlot: PhotoSlot | null }
  | { ok: false; status: 400 | 413 | 415; error: string };

async function pruneExpiredPendingMedia(): Promise<void> {
  try {
    const cutoff = new Date(Date.now() - PENDING_MEDIA_TTL_MS);
    const expired = await getDb()
      .delete(media)
      .where(and(eq(media.status, "pending"), lt(media.createdAt, cutoff)))
      .returning({ storagePath: media.storagePath });

    await Promise.all(expired.map((row) => deleteObject(row.storagePath)));
  } catch {
    // Opportunistic TTL cleanup must never block live uploads.
  }
}

export async function uploadUserMedia(params: {
  userId: string;
  file: File;
  kind: "photo" | "audio";
  photoSlot?: PhotoSlot | null;
  durationSec: number | null;
  consentLogged?: boolean;
}): Promise<UploadMediaResult> {
  const maxBytes = params.kind === "photo" ? MAX_PHOTO_BYTES : MAX_AUDIO_BYTES;
  if (params.file.size <= 0) {
    return { ok: false, status: 400, error: "empty_file" };
  }
  if (params.file.size > maxBytes) {
    return { ok: false, status: 413, error: "file_too_large" };
  }

  const bytes = new Uint8Array(await params.file.arrayBuffer());
  if (bytes.byteLength === 0) {
    return { ok: false, status: 400, error: "empty_file" };
  }
  if (bytes.byteLength > maxBytes) {
    return { ok: false, status: 413, error: "file_too_large" };
  }

  let mimeType: string;
  let extension: string;

  if (params.kind === "photo") {
    const detected = detectImageMime(bytes);
    if (!detected) {
      return { ok: false, status: 415, error: "unsupported_media_type" };
    }
    mimeType = detected;
    extension = extensionForImageMime(detected);
  } else {
    const detected = detectAudioMime(bytes);
    if (!detected) {
      return { ok: false, status: 415, error: "unsupported_media_type" };
    }
    const declared = normalizeAudioMime(params.file.type);
    mimeType = declared?.mime ?? detected.mime;
    extension = detected.ext;
  }

  void pruneExpiredPendingMedia();

  const photoSlot: PhotoSlot | null = params.kind === "photo" ? (params.photoSlot ?? null) : null;
  const storagePath = generateStoragePath(extension);
  await saveObject(storagePath, bytes, mimeType);

  try {
    const [inserted] = await getDb()
      .insert(media)
      .values({
        kind: params.kind,
        photoSlot,
        status: "pending",
        storagePath,
        mimeType,
        sizeBytes: bytes.byteLength,
        durationSec: params.durationSec,
        uploadedBy: params.userId,
        consentLogged: params.consentLogged ?? true,
      })
      .returning({ id: media.id, kind: media.kind, photoSlot: media.photoSlot });

    if (!inserted) {
      await deleteObject(storagePath);
      return { ok: false, status: 400, error: "upload_failed" };
    }

    return {
      ok: true,
      id: inserted.id,
      kind: inserted.kind,
      photoSlot: inserted.photoSlot,
    };
  } catch (error) {
    await deleteObject(storagePath);
    throw error;
  }
}

export async function deletePendingUserMedia(userId: string, mediaId: string): Promise<boolean> {
  const deleted = await getDb()
    .delete(media)
    .where(and(eq(media.id, mediaId), eq(media.uploadedBy, userId), eq(media.status, "pending")))
    .returning({ storagePath: media.storagePath });

  const [row] = deleted;
  if (!row) {
    return false;
  }
  await deleteObject(row.storagePath);
  return true;
}

export async function getMediaRecord(id: string) {
  const [record] = await getDb().select().from(media).where(eq(media.id, id)).limit(1);
  return record ?? null;
}
