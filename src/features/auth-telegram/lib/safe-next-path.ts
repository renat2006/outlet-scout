const SAFE_INTERNAL_NEXT_RE =
  /^\/(?:en|id|ru)\/(?:app|visit|admin)(?:\/[a-zA-Z0-9_-]+)*(?:\?[a-zA-Z0-9=&_%-]*)?$/;

/**
 * Validates a post-login redirect target strictly as an internal app route
 * and strips the leading locale segment for `next-intl` router navigation.
 */
export function sanitizeNextPath(raw: string | null | undefined): {
  fullPath: string;
  routerPath: string;
} | null {
  if (!raw || typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!SAFE_INTERNAL_NEXT_RE.test(trimmed) || trimmed.includes("..")) {
    return null;
  }
  const routerPath = trimmed.replace(/^\/(?:en|id|ru)/, "") || "/app";
  return { fullPath: trimmed, routerPath };
}
