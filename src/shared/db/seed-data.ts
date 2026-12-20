import type { LocalizedName } from "./schema";

export const SEED_COUNTRY = {
  isoCode: "ID",
  nameI18n: {
    en: "Indonesia",
    id: "Indonesia",
    ru: "Индонезия",
  } satisfies LocalizedName,
  currency: "IDR",
  defaultLocale: "id",
  timezone: "Asia/Jakarta",
  centerLat: -2.5,
  centerLng: 118.0,
  defaultZoom: 5,
  isActive: true,
} as const;

export const SEED_CITY = {
  slug: "jakarta",
  nameI18n: {
    en: "Jakarta",
    id: "Jakarta",
    ru: "Джакарта",
  } satisfies LocalizedName,
  centerLat: -6.2088,
  centerLng: 106.8456,
  bboxSouth: -6.37,
  bboxNorth: -6.08,
  bboxWest: 106.68,
  bboxEast: 106.99,
  defaultZoom: 11,
  isActive: true,
} as const;

export const SEED_BRANDS = [
  { slug: "samsung", name: "Samsung", sortOrder: 10 },
  { slug: "apple", name: "Apple", sortOrder: 20 },
  { slug: "xiaomi", name: "Xiaomi", sortOrder: 30 },
  { slug: "oppo", name: "OPPO", sortOrder: 40 },
  { slug: "vivo", name: "vivo", sortOrder: 50 },
  { slug: "infinix", name: "Infinix", sortOrder: 60 },
  { slug: "realme", name: "realme", sortOrder: 70 },
  { slug: "tecno", name: "TECNO", sortOrder: 80 },
  { slug: "poco", name: "POCO", sortOrder: 90 },
  { slug: "itel", name: "itel", sortOrder: 100 },
  { slug: "iqoo", name: "iQOO", sortOrder: 110 },
  { slug: "honor", name: "HONOR", sortOrder: 120 },
  { slug: "huawei", name: "Huawei", sortOrder: 130 },
  { slug: "zte-nubia", name: "ZTE / nubia", sortOrder: 140 },
  { slug: "motorola", name: "Motorola", sortOrder: 150 },
  { slug: "asus", name: "ASUS / ROG", sortOrder: 160 },
] as const;

export const SEED_PROVIDERS_ID = [
  { slug: "kredivo", name: "Kredivo", type: "bnpl", sortOrder: 10 },
  { slug: "indodana", name: "Indodana PayLater", type: "bnpl", sortOrder: 20 },
  { slug: "spaylater", name: "SPayLater", type: "bnpl", sortOrder: 30 },
  { slug: "akulaku", name: "Akulaku PayLater", type: "bnpl", sortOrder: 40 },
  { slug: "julo", name: "JULO", type: "bnpl", sortOrder: 45 },
  { slug: "gopaylater", name: "GoPay Later", type: "bnpl", sortOrder: 50 },
  { slug: "blibli-tiket-paylater", name: "Blibli Tiket PayLater", type: "bnpl", sortOrder: 55 },
  { slug: "atome", name: "Atome", type: "bnpl", sortOrder: 60 },
  { slug: "home-credit", name: "Home Credit", type: "multifinance", sortOrder: 70 },
  { slug: "aeon-credit", name: "AEON Credit", type: "multifinance", sortOrder: 75 },
  { slug: "kredit-plus", name: "KreditPlus", type: "multifinance", sortOrder: 80 },
  { slug: "megazip", name: "MegaZip", type: "multifinance", sortOrder: 85 },
  { slug: "spektra", name: "FIFGROUP Spektra", type: "multifinance", sortOrder: 90 },
  { slug: "adira-finance", name: "Adira Finance", type: "multifinance", sortOrder: 94 },
  { slug: "baf", name: "BAF", type: "multifinance", sortOrder: 98 },
  { slug: "samsung-finance-plus", name: "Samsung Finance+", type: "oem", sortOrder: 100 },
  { slug: "vast-finance", name: "Vast Finance (vivo)", type: "oem", sortOrder: 110 },
  { slug: "oppo-finance", name: "OPPO Finance", type: "oem", sortOrder: 115 },
  { slug: "payjoy", name: "PayJoy", type: "oem", sortOrder: 120 },
  { slug: "bank-card-0", name: "Cicilan Kartu Kredit 0%", type: "bank_card", sortOrder: 130 },
] as const;

export interface SeedMall {
  slug: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export const SEED_JAKARTA_MALLS: readonly SeedMall[] = [
  {
    slug: "itc-roxy-mas",
    name: "ITC Roxy Mas",
    address: "Jl. KH Hasyim Ashari No. 125, Cideng, Gambir, Jakarta Pusat 10150",
    lat: -6.166277,
    lng: 106.802805,
  },
  {
    slug: "mall-ambasador",
    name: "Mall Ambasador",
    address: "Jl. Prof. Dr. Satrio Kav. 44–46, Karet Kuningan, Setiabudi, Jakarta Selatan 12940",
    lat: -6.223657,
    lng: 106.826411,
  },
  {
    slug: "itc-kuningan",
    name: "ITC Kuningan",
    address: "Jl. Prof. Dr. Satrio, Karet Kuningan, Setiabudi, Jakarta Selatan 12940",
    lat: -6.223298,
    lng: 106.826,
  },
  {
    slug: "itc-cempaka-mas-mega-grosir",
    name: "ITC Cempaka Mas Mega Grosir",
    address: "Jl. Letjen Suprapto, Sumur Batu, Kemayoran, Jakarta Pusat 10640",
    lat: -6.164661,
    lng: 106.877495,
  },
  {
    slug: "itc-mangga-dua",
    name: "ITC Mangga Dua",
    address: "Jl. Mangga Dua Raya No. 11, Ancol, Pademangan, Jakarta Utara 14430",
    lat: -6.13638,
    lng: 106.82405,
  },
  {
    slug: "itc-fatmawati",
    name: "ITC Fatmawati",
    address: "Jl. RS. Fatmawati Raya No. 39, Cipete Utara, Kebayoran Baru, Jakarta Selatan 12150",
    lat: -6.25638,
    lng: 106.79722,
  },
  {
    slug: "grand-indonesia-east-mall",
    name: "Grand Indonesia East Mall",
    address: "Jl. M.H. Thamrin No. 1, Kebon Melati, Menteng, Jakarta Pusat 10310",
    lat: -6.196194,
    lng: 106.821816,
  },
  {
    slug: "mall-kota-kasablanka",
    name: "Mall Kota Kasablanka",
    address: "Jl. Raya Casablanca Kav. 88, Menteng Dalam, Tebet, Jakarta Selatan 12870",
    lat: -6.223889,
    lng: 106.842872,
  },
  {
    slug: "pondok-indah-mall-2",
    name: "Pondok Indah Mall 2",
    address:
      "Jl. Metro Pondok Indah Kav. IV/TA, Pondok Pinang, Kebayoran Lama, Jakarta Selatan 12310",
    lat: -6.265534,
    lng: 106.782695,
  },
  {
    slug: "central-park-mall",
    name: "Central Park Mall",
    address:
      "Jl. Letjen S. Parman Kav. 28, Tanjung Duren Selatan, Grogol Petamburan, Jakarta Barat 11470",
    lat: -6.177693,
    lng: 106.791316,
  },
  {
    slug: "summarecon-mall-kelapa-gading-3",
    name: "Summarecon Mall Kelapa Gading 3",
    address: "Jl. Boulevard Raya Blok M, Kelapa Gading Timur, Kelapa Gading, Jakarta Utara 14240",
    lat: -6.157709,
    lng: 106.908421,
  },
  {
    slug: "aeon-mall-jakarta-garden-city",
    name: "AEON Mall Jakarta Garden City",
    address: "Jl. Jakarta Garden City Boulevard No. 1, Cakung Timur, Cakung, Jakarta Timur 13910",
    lat: -6.171702,
    lng: 106.952195,
  },
];

export interface SeedOutlet {
  slug: string;
  storeName: string;
  mallName: string;
  floor: string | null;
  unitNo: string | null;
  address: string;
  lat: number;
  lng: number;
  gmapsQuery: string;
}

export const SEED_JAKARTA_OUTLETS: readonly SeedOutlet[] = [
  {
    slug: "erafone-grand-indonesia",
    storeName: "Erafone Grand Indonesia",
    mallName: "Grand Indonesia East Mall",
    floor: "3A",
    unitNo: "22",
    address: "Jl. M.H. Thamrin No. 1, Kebon Melati, Menteng, Jakarta Pusat 10310",
    lat: -6.196194,
    lng: 106.821816,
    gmapsQuery: "Erafone+Grand+Indonesia+East+Mall+Jakarta",
  },
  {
    slug: "ibox-kota-kasablanka",
    storeName: "iBox Mall Kota Kasablanka",
    mallName: "Mall Kota Kasablanka",
    floor: "UG",
    unitNo: "36–38",
    address: "Jl. Raya Casablanca Kav. 88, Menteng Dalam, Tebet, Jakarta Selatan 12870",
    lat: -6.223889,
    lng: 106.842872,
    gmapsQuery: "iBox+Mall+Kota+Kasablanka+Jakarta",
  },
  {
    slug: "digimap-pondok-indah-mall-2",
    storeName: "Digimap Pondok Indah Mall 2",
    mallName: "Pondok Indah Mall 2",
    floor: "GF",
    unitNo: null,
    address:
      "Jl. Metro Pondok Indah Kav. IV/TA, Pondok Pinang, Kebayoran Lama, Jakarta Selatan 12310",
    lat: -6.265534,
    lng: 106.782695,
    gmapsQuery: "Digimap+Pondok+Indah+Mall+2+Jakarta",
  },
  {
    slug: "erafone-central-park",
    storeName: "Erafone Central Park",
    mallName: "Central Park Mall",
    floor: "1",
    unitNo: "102",
    address:
      "Jl. Letjen S. Parman Kav. 28, Tanjung Duren Selatan, Grogol Petamburan, Jakarta Barat 11470",
    lat: -6.177693,
    lng: 106.791316,
    gmapsQuery: "Erafone+Central+Park+Jakarta",
  },
  {
    slug: "samsung-ses-kelapa-gading-2",
    storeName: "Samsung Experience Store Mall Kelapa Gading 3",
    mallName: "Summarecon Mall Kelapa Gading 3",
    floor: null,
    unitNo: null,
    address: "Jl. Boulevard Raya Blok M, Kelapa Gading Timur, Kelapa Gading, Jakarta Utara 14240",
    lat: -6.157709,
    lng: 106.908421,
    gmapsQuery: "Samsung+Experience+Store+Mall+Kelapa+Gading+3+Jakarta",
  },
  {
    slug: "xiaomi-aeon-jakarta-garden-city",
    storeName: "Xiaomi Authorized Store AEON Mall Jakarta Garden City",
    mallName: "AEON Mall Jakarta Garden City",
    floor: "GF",
    unitNo: "G-32",
    address: "Jl. Jakarta Garden City Boulevard No. 1, Cakung Timur, Cakung, Jakarta Timur 13910",
    lat: -6.171702,
    lng: 106.952195,
    gmapsQuery: "Xiaomi+Authorized+Store+AEON+Mall+Jakarta+Garden+City",
  },
  {
    slug: "sumber-roxy-itc-roxy-mas",
    storeName: "Sumber Roxy",
    mallName: "ITC Roxy Mas",
    floor: "Lantai Dasar",
    unitNo: "86",
    address: "Jl. KH Hasyim Ashari No. 125, Cideng, Gambir, Jakarta Pusat 10150",
    lat: -6.166277,
    lng: 106.802805,
    gmapsQuery: "Sumber+Roxy+ITC+Roxy+Mas+Jakarta",
  },
  {
    slug: "maujual-mall-ambasador",
    storeName: "Maujual - Mall Ambasador",
    mallName: "Mall Ambasador",
    floor: "Lantai 3",
    unitNo: "5",
    address: "Jl. Prof. Dr. Satrio Kav. 44–46, Karet Kuningan, Setiabudi, Jakarta Selatan 12940",
    lat: -6.223657,
    lng: 106.826411,
    gmapsQuery: "Maujual+Mall+Ambasador+Jakarta",
  },
  {
    slug: "jakarta-gadget-itc-kuningan",
    storeName: "Jakarta Gadget",
    mallName: "ITC Kuningan",
    floor: "3 (Jembatan 2)",
    unitNo: "42",
    address: "Jl. Prof. Dr. Satrio, Karet Kuningan, Setiabudi, Jakarta Selatan 12940",
    lat: -6.223298,
    lng: 106.826,
    gmapsQuery: "Jakarta+Gadget+ITC+Kuningan+Jakarta",
  },
  {
    slug: "sentra-ponsel-itc-cempaka-mas",
    storeName: "Sentra Ponsel - ITC Cempaka Mas",
    mallName: "ITC Cempaka Mas Mega Grosir",
    floor: "4",
    unitNo: "Blok A No. 7–8",
    address: "Jl. Letjen Suprapto, Sumur Batu, Kemayoran, Jakarta Pusat 10640",
    lat: -6.164661,
    lng: 106.877495,
    gmapsQuery: "Sentra+Ponsel+ITC+Cempaka+Mas+Jakarta",
  },
];
