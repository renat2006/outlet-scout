export interface OutletListItem {
  id: string;
  visited: boolean;
  cityId: string;
  mallId: string | null;
  storeName: string;
  mallName: string | null;
  address: string | null;
  floor: string | null;
  unitNo: string | null;
  lat: number;
  lng: number;
}
