import type { GpsStatus } from "./gps";

export interface RecentVisitItem {
  id: string;
  outletName: string;
  mallName: string | null;
  createdAt: string;
  gpsStatus: GpsStatus;
  distanceM: number | null;
  photoCount: number;
}
