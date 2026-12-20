export interface Coordinates {
  lat: number;
  lng: number;
}

export interface ParsedMapsText {
  url: string | null;
  placeName: string | null;
  address: string | null;
  coordinates: Coordinates | null;
}

const BANG_3D_4D_RE = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/;
const AT_COORDS_RE = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:[,/z?&#]|$)/;
const PAIR_RE = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;
const HTTPS_URL_RE = /https:\/\/[^\s<>"')]+/i;
const PLACE_PATH_RE = /\/maps\/place\/([^/@?]+)/i;

function toValidCoordinates(rawLat: string, rawLng: string): Coordinates | null {
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

function parsePair(text: string): Coordinates | null {
  const match = PAIR_RE.exec(text);
  if (!match?.[1] || !match[2]) return null;
  return toValidCoordinates(match[1], match[2]);
}

function extractQueryParams(input: string): URLSearchParams | null {
  if (input.startsWith("?")) {
    return new URLSearchParams(input.slice(1));
  }
  try {
    return new URL(input).searchParams;
  } catch {
    return null;
  }
}

function cleanPlaceLabel(raw: string): string | null {
  const cleaned = raw
    .replace(/\+/g, " ")
    .replace(/\s*[·|-]\s*Google\s+(Maps|Карты).*$/i, "")
    .trim();
  if (!cleaned || PAIR_RE.test(cleaned) || cleaned.startsWith("https://")) {
    return null;
  }
  return cleaned.slice(0, 120);
}

export function extractPlaceNameFromUrl(url: string): string | null {
  const placeMatch = PLACE_PATH_RE.exec(url);
  if (placeMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(placeMatch[1]);
      const cleaned = cleanPlaceLabel(decoded);
      if (cleaned) return cleaned;
    } catch {
      const cleaned = cleanPlaceLabel(placeMatch[1]);
      if (cleaned) return cleaned;
    }
  }
  const params = extractQueryParams(url);
  if (params) {
    for (const key of ["query", "q"] as const) {
      const val = params.get(key);
      if (val) {
        const cleaned = cleanPlaceLabel(val);
        if (cleaned) return cleaned;
      }
    }
  }
  return null;
}

export function parseGoogleMapsCoordinates(input: string): Coordinates | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const extractedUrl = HTTPS_URL_RE.exec(trimmed)?.[0] ?? trimmed;

  const pinMatch = BANG_3D_4D_RE.exec(extractedUrl);
  if (pinMatch?.[1] && pinMatch[2]) {
    return toValidCoordinates(pinMatch[1], pinMatch[2]);
  }

  const params = extractQueryParams(extractedUrl);
  if (params) {
    for (const key of ["q", "ll", "query", "destination"] as const) {
      const value = params.get(key);
      if (value) {
        const coords = parsePair(value);
        if (coords) return coords;
      }
    }
  }

  const atMatch = AT_COORDS_RE.exec(extractedUrl);
  if (atMatch?.[1] && atMatch[2]) {
    return toValidCoordinates(atMatch[1], atMatch[2]);
  }

  return parsePair(trimmed);
}

export function parseMapsShareInput(input: string): ParsedMapsText {
  const trimmed = input.trim();
  if (!trimmed) {
    return { url: null, placeName: null, address: null, coordinates: null };
  }

  const urlMatch = HTTPS_URL_RE.exec(trimmed);
  const url = urlMatch ? urlMatch[0].replace(/[.,;!?]+$/, "") : null;

  const nonUrlLines = trimmed
    .split(/\r?\n/)
    .map((line) => line.replace(HTTPS_URL_RE, "").trim())
    .filter((line) => line.length > 0 && !PAIR_RE.test(line));

  const lineName = nonUrlLines[0] ? cleanPlaceLabel(nonUrlLines[0]) : null;
  const lineAddress = nonUrlLines.length > 1 ? nonUrlLines.slice(1).join(", ").slice(0, 200) : null;
  const urlName = url ? extractPlaceNameFromUrl(url) : null;

  return {
    url,
    placeName: lineName ?? urlName,
    address: lineAddress,
    coordinates: parseGoogleMapsCoordinates(url ?? trimmed),
  };
}
