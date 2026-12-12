export type GpsStatus = "near" | "far" | "weak" | "none";

export const GPS_NEAR_THRESHOLD_METERS = 150;
export const GPS_WEAK_ACCURACY_METERS = 150;

export function classifyGpsStatus(distanceM: number | null, accuracyM: number | null): GpsStatus {
  if (distanceM === null || !Number.isFinite(distanceM)) {
    return "none";
  }
  if (accuracyM !== null && Number.isFinite(accuracyM) && accuracyM > GPS_WEAK_ACCURACY_METERS) {
    return "weak";
  }
  return distanceM <= GPS_NEAR_THRESHOLD_METERS ? "near" : "far";
}
