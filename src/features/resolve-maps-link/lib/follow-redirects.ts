import {
  type Coordinates,
  extractPlaceNameFromUrl,
  parseGoogleMapsCoordinates,
  parseMapsShareInput,
} from "@/shared/lib";

const GOOGLE_HOST_RE = /^(?:www\.|maps\.)?google\.(?:com|[a-z]{2}|com\.[a-z]{2}|co\.[a-z]{2})$/i;

function resolveAllowlistedOrigin(host: string): string | null {
  const lower = host.toLowerCase();
  if (lower === "maps.app.goo.gl" || lower === "goo.gl") {
    return `https://${lower}`;
  }
  if (GOOGLE_HOST_RE.test(lower)) {
    return `https://${lower}`;
  }
  return null;
}

const MAX_HOPS = 5;
const MAX_HTML_BYTES = 200 * 1024;
const TIMEOUT_MS = 5000;

const HTML_3D_4D_RE = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/;
const HTML_AT_RE = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:[,/z?&"'\\]|$)/;
const OG_TITLE_RE =
  /<meta[^>]+(?:property|name)=["'](?:og:title|twitter:title)["'][^>]+content=["']([^"']+)["']/i;
const TITLE_TAG_RE = /<title>([^<]+)<\/title>/i;

type ResolveMapsResult =
  | { ok: true; lat: number; lng: number; placeName?: string | null; address?: string | null }
  | { ok: false; error: "unsupported" | "unresolved" };

interface AllowlistedTarget {
  origin: string;
  pathname: string;
  search: string;
  href: string;
}

function parseAllowlistedTarget(rawUrl: string): AllowlistedTarget | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return null;
    if (parsed.port !== "" || parsed.username !== "" || parsed.password !== "") return null;

    const origin = resolveAllowlistedOrigin(parsed.hostname.toLowerCase());
    if (!origin) return null;

    const pathname = parsed.pathname.startsWith("/") ? parsed.pathname : `/${parsed.pathname}`;
    if (pathname.startsWith("//") || pathname.includes("\\")) return null;

    const search = parsed.search.startsWith("?") ? parsed.search : "";
    return {
      origin,
      pathname,
      search,
      href: `${origin}${pathname}${search}`,
    };
  } catch {
    return null;
  }
}

function validatePair(rawLat: string, rawLng: string): Coordinates | null {
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

function cleanHtmlTitle(raw: string): string | null {
  const decoded = raw
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s*[·|-]\s*Google\s+(Maps|Карты).*$/i, "")
    .trim();
  if (!decoded || /^Google\s*(Maps|Карты)?$/i.test(decoded)) return null;
  return decoded.slice(0, 120);
}

function extractFromHtml(html: string): { coords: Coordinates | null; placeName: string | null } {
  const ogTitle = OG_TITLE_RE.exec(html)?.[1];
  const tagTitle = TITLE_TAG_RE.exec(html)?.[1];
  const placeName =
    (ogTitle ? cleanHtmlTitle(ogTitle) : null) ?? (tagTitle ? cleanHtmlTitle(tagTitle) : null);

  const pinMatch = HTML_3D_4D_RE.exec(html);
  if (pinMatch?.[1] && pinMatch[2]) {
    const coords = validatePair(pinMatch[1], pinMatch[2]);
    if (coords) return { coords, placeName };
  }
  const atMatch = HTML_AT_RE.exec(html);
  if (atMatch?.[1] && atMatch[2]) {
    const coords = validatePair(atMatch[1], atMatch[2]);
    if (coords) return { coords, placeName };
  }
  return { coords: null, placeName };
}

async function readTextCapped(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) {
    const text = await response.text();
    return text.slice(0, maxBytes);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (total < maxBytes) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const remaining = maxBytes - total;
      chunks.push(value.byteLength > remaining ? value.subarray(0, remaining) : value);
      total += Math.min(value.byteLength, remaining);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}

export async function resolveGoogleMapsUrl(
  rawInput: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ResolveMapsResult> {
  const share = parseMapsShareInput(rawInput);
  const candidateUrl = share.url ?? rawInput.trim();
  const initial = parseAllowlistedTarget(candidateUrl);
  if (!initial) {
    return { ok: false, error: "unsupported" };
  }

  const immediate = parseGoogleMapsCoordinates(initial.href);
  if (immediate) {
    return {
      ok: true,
      ...immediate,
      placeName: share.placeName ?? extractPlaceNameFromUrl(initial.href),
      address: share.address,
    };
  }

  let current = initial;
  let discoveredName = share.placeName;

  for (let hop = 0; hop <= MAX_HOPS; hop += 1) {
    let response: Response;
    try {
      const requestUrl = `${current.origin}${current.pathname}${current.search}`;
      response = await fetchImpl(requestUrl, {
        method: "GET",
        redirect: "manual",
        credentials: "omit",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      return { ok: false, error: "unresolved" };
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || hop === MAX_HOPS) {
        return { ok: false, error: "unresolved" };
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(location, current.origin);
      } catch {
        return { ok: false, error: "unsupported" };
      }

      const validated = parseAllowlistedTarget(nextUrl.toString());
      if (!validated) {
        return { ok: false, error: "unsupported" };
      }

      discoveredName = discoveredName ?? extractPlaceNameFromUrl(validated.href);

      const fromRedirect = parseGoogleMapsCoordinates(validated.href);
      if (fromRedirect) {
        return {
          ok: true,
          ...fromRedirect,
          placeName: discoveredName,
          address: share.address,
        };
      }

      current = validated;
      continue;
    }

    if (response.status === 200) {
      const html = await readTextCapped(response, MAX_HTML_BYTES);
      const fromHtml = extractFromHtml(html);
      if (fromHtml.coords) {
        return {
          ok: true,
          ...fromHtml.coords,
          placeName: discoveredName ?? fromHtml.placeName,
          address: share.address,
        };
      }
    }

    return { ok: false, error: "unresolved" };
  }

  return { ok: false, error: "unresolved" };
}
