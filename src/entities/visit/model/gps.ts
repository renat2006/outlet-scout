export type GpsStatus = "near" | "far" | "weak" | "none";

export const GPS_NEAR_THRESHOLD_METERS = 150;
export const GPS_WEAK_ACCURACY_METERS = 150;
const GPS_CERTAIN_FAR_FLOOR_METERS = 500;

export function classifyGpsStatus(distanceM: number | null, accuracyM: number | null): GpsStatus {
  if (distanceM === null || !Number.isFinite(distanceM)) {
    return "none";
  }
  if (accuracyM !== null && Number.isFinite(accuracyM) && accuracyM > GPS_WEAK_ACCURACY_METERS) {
    // Even with coarse GPS, if the entire uncertainty circle sits >150m & >500m away, it is provably far.
    if (distanceM > Math.max(GPS_CERTAIN_FAR_FLOOR_METERS, accuracyM + GPS_NEAR_THRESHOLD_METERS)) {
      return "far";
    }
    return "weak";
  }
  return distanceM <= GPS_NEAR_THRESHOLD_METERS ? "near" : "far";
}
