import { computeResizedDimensions } from "@/shared/lib";

const MAX_PHOTO_SIDE = 1600;
const JPEG_QUALITY = 0.82;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_FALLBACK_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function compressPhotoForUpload(file: File): Promise<File> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const target = computeResizedDimensions(bitmap.width, bitmap.height, MAX_PHOTO_SIDE);
    const canvas = document.createElement("canvas");
    canvas.width = target.width;
    canvas.height = target.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(bitmap, 0, 0, target.width, target.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), "image/jpeg", JPEG_QUALITY);
    });

    if (!blob || blob.size === 0 || blob.size > MAX_UPLOAD_BYTES) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "photo";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    if (ALLOWED_FALLBACK_MIMES.has(file.type) && file.size <= MAX_UPLOAD_BYTES) {
      return file;
    }
    return file;
  } finally {
    bitmap?.close();
  }
}
