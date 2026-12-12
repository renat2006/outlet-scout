import { describe, expect, it } from "vitest";
import {
  detectAudioMime,
  detectImageMime,
  extensionForImageMime,
  normalizeAudioMime,
} from "./magic-bytes";

describe("detectImageMime", () => {
  it("detects JPEG, PNG, and WebP from magic bytes", () => {
    expect(detectImageMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(
      detectImageMime(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])),
    ).toBe("image/png");
    expect(
      detectImageMime(
        new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]),
      ),
    ).toBe("image/webp");
  });

  it("rejects spoofed or unknown byte headers", () => {
    expect(detectImageMime(new Uint8Array([0x3c, 0x73, 0x76, 0x67]))).toBeNull();
    expect(detectImageMime(new Uint8Array([0x47, 0x49, 0x46, 0x38]))).toBeNull();
    expect(detectImageMime(new Uint8Array([]))).toBeNull();
  });

  it("maps image extensions and normalizes audio MIME parameters", () => {
    expect(extensionForImageMime("image/jpeg")).toBe("jpg");
    expect(extensionForImageMime("image/png")).toBe("png");
    expect(extensionForImageMime("image/webp")).toBe("webp");

    expect(normalizeAudioMime("audio/webm;codecs=opus")).toEqual({
      mime: "audio/webm",
      ext: "webm",
    });
    expect(normalizeAudioMime("audio/mp4")).toEqual({ mime: "audio/mp4", ext: "m4a" });
    expect(normalizeAudioMime("application/octet-stream")).toBeNull();

    expect(detectAudioMime(new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x01]))).toEqual({
      mime: "audio/webm",
      ext: "webm",
    });
    expect(
      detectAudioMime(new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70])),
    ).toEqual({
      mime: "audio/mp4",
      ext: "m4a",
    });
    expect(detectAudioMime(new Uint8Array([0x3c, 0x68, 0x74, 0x6d, 0x6c]))).toBeNull();
  });
});
