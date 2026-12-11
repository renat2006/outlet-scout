export interface Coordinates {
  lat: number;
  lng: number;
}

const BANG_3D_4D_RE = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/;
const AT_COORDS_RE = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:[,/z?&#]|$)/;
const PAIR_RE = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/;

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

export function parseGoogleMapsCoordinates(input: string): Coordinates | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const pinMatch = BANG_3D_4D_RE.exec(trimmed);
  if (pinMatch?.[1] && pinMatch[2]) {
    return toValidCoordinates(pinMatch[1], pinMatch[2]);
  }

  const params = extractQueryParams(trimmed);
  if (params) {
    for (const key of ["q", "ll", "query"] as const) {
      const value = params.get(key);
      if (value) {
        const coords = parsePair(value);
        if (coords) return coords;
      }
    }
  }

  const atMatch = AT_COORDS_RE.exec(trimmed);
  if (atMatch?.[1] && atMatch[2]) {
    return toValidCoordinates(atMatch[1], atMatch[2]);
  }

  return parsePair(trimmed);
}
