function decodeBase64UrlToUtf8(encoded: string): string {
  const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + "=".repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function decodeTelegramAuthResult(hashFragment: string): Record<string, unknown> | null {
  const cleaned = hashFragment.startsWith("#") ? hashFragment.slice(1) : hashFragment;
  if (!cleaned) return null;

  const params = new URLSearchParams(cleaned);
  const raw = params.get("tgAuthResult");
  if (!raw) return null;

  try {
    const decoded = decodeBase64UrlToUtf8(raw);
    const parsed: unknown = JSON.parse(decoded);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}
