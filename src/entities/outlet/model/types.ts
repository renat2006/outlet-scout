export interface OutletListItem {
  id: string;
  visited: boolean;
  cityId: string;
  storeName: string;
  mallName: string | null;
  floor: string | null;
  unitNo: string | null;
  lat: number;
  lng: number;
}
