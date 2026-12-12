# Outlet Scout

[![CI](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml/badge.svg)](https://github.com/renat2006/outlet-scout/actions/workflows/ci.yml)
[![Live App](https://img.shields.io/badge/Live_App-scout.renat.site-2453FF)](https://scout.renat.site/id)
[![Video Demo](https://img.shields.io/badge/%E2%96%B6_Video_Demo-2m_33s_%C2%B7_1080p-0D0E11)](https://scout.renat.site/demo)
[![Telegram Bot](https://img.shields.io/badge/Telegram-@outlet__scout__bot-26A5E4)](https://t.me/outlet_scout_bot)
[![Figma v2](https://img.shields.io/badge/Figma-Design_System_v2-0B0B0F)](https://www.figma.com/design/DoS7Lu6RLlwOWghldlp7B9)

[English](./README.md) · [Русский](./README.ru.md) · **Bahasa Indonesia**

Outlet Scout adalah aplikasi web _mobile-first_ untuk kunjungan lapangan (_field scouting_) toko smartphone dan pemetaan prospek mitra pembiayaan cicilan / PayLater di konter. Tim lapangan mencatat lokasi toko, merek HP, volume penjualan bulanan, layanan cicilan aktif, serta bukti foto dan catatan suara langsung dari ponsel; manajer operasional memantau cakupan di peta vektor, membandingkan kunjungan ulang, serta menambah negara dan kota baru tanpa perubahan kode.

![Outlet Scout — Peta Operasional & Formulir Lapangan Seluler](./docs/assets/hero-overview.png)

- **Aplikasi Produksi:** [scout.renat.site/id](https://scout.renat.site/id) ([`/en`](https://scout.renat.site/en) · [`/ru`](https://scout.renat.site/ru))
- **Video Demo Produk (`2m 33d` · `1080p`):** [Tonton di Browser](https://scout.renat.site/demo) · [Stream MP4 Langsung](https://scout.renat.site/demo/outlet-scout-demo.mp4) · [Salinan di Repo](./docs/assets/outlet-scout-demo.mp4) · [Master Rilis `v1.0.0`](https://github.com/renat2006/outlet-scout/releases/tag/v1.0.0)
- **Bot Login Telegram:** [@outlet_scout_bot](https://t.me/outlet_scout_bot)
- **Desain Produk & CJM (Figma v2):** [Outlet Scout — Product Design](https://www.figma.com/design/DoS7Lu6RLlwOWghldlp7B9)
- **Dokumentasi Arsitektur & ADR:** [docs/README.md](./docs/README.md)

---

## Video Demo Produk (2:33)

[![Outlet Scout — Video Demo Produk (2m 33d · 1080p)](./docs/assets/demo-video-poster.png)](https://scout.renat.site/demo)

**[▶ Buka Pemutar Interaktif (`scout.renat.site/demo`)](https://scout.renat.site/demo)** · **[Stream `1080p` Langsung](https://scout.renat.site/demo/outlet-scout-demo.mp4)** · **[Berkas di Repo (`docs/assets/`)](./docs/assets/outlet-scout-demo.mp4)** · **[Master Studio (`Rilis v1.0.0`)](https://github.com/renat2006/outlet-scout/releases/download/v1.0.0/outlet-scout-demo-1080p-master.mp4)**

| Waktu                                             | Bagian                             | Yang ditunjukkan                                                                                                                                                       |
| :------------------------------------------------ | :--------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [**`0:00`**](https://scout.renat.site/demo?t=0)   | **Gambaran Sistem**                | Hubungan antara formulir seluler agen lapangan dan peta operasional MapLibre pada uji coba Jakarta.                                                                    |
| [**`0:17`**](https://scout.renat.site/demo?t=17)  | **Langkah 1 — Toko & GPS**         | Login satu ketukan via Telegram, urutan jarak GPS, filter `Belum dikunjungi tim`, pencarian lantai mal/ITC, pin peta & penjaga duplikat 100 m.                         |
| [**`0:39`**](https://scout.renat.site/demo?t=39)  | **Langkah 2 — Omzet & Cicilan**    | Kalkulator konter `Per hari × 30` (`6/hari -> 180/bln`), tiga status cicilan tegas (`Ada` / `Tunai & QRIS` / `Belum tahu`), dan 18 layanan OJK.                        |
| [**`1:00`**](https://scout.renat.site/demo?t=60)  | **Langkah 3 — Offline & `UU PDP`** | Dikte suara catatan, persetujuan rekam penjual sesuai `UU PDP`, simulasi sinyal terputus di gedung mal dengan penyimpanan foto `IndexedDB` & kirim ulang otomatis.     |
| [**`1:22`**](https://scout.renat.site/demo?t=82)  | **Saring Prospek & CSV**           | Peta MapLibre penuh layar, cincin toko belum dikunjungi (`○`), filter cepat `150+ unit/bulan` + `Tanpa cicilan` menurut laporan terakhir, serta ekspor CSV.            |
| [**`1:43`**](https://scout.renat.site/demo?t=103) | **Detail Bukti & PostGIS**         | Panel `Sumber Roxy` dengan pertumbuhan `+40 unit/bln` pada kunjungan ulang setelah aktivasi Home Credit, foto penuh, audio _streaming_, dan verifikasi PostGIS `11 m`. |
| [**`2:06`**](https://scout.renat.site/demo?t=126) | **Ekspansi Tanpa Kode & `i18n`**   | Penambahan kota `Surabaya` lewat tautan Google Maps tanpa kode, katalog cicilan negara, peran tim Telegram, dan pergantian bahasa `RU -> ID -> EN`.                    |

---

## Coba dalam 2 Menit

| Langkah                                       | Halaman                              | Yang bisa dicoba                                                                                                                                                                                                                                                                                                                                                                                                                                |
| :-------------------------------------------- | :----------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Masuk & ganti bahasa**                   | [`/id`](https://scout.renat.site/id) | Masuk dengan satu ketukan lewat Telegram (`@outlet_scout_bot`). Ganti bahasa antarmuka (**Bahasa Indonesia**, **English**, **Русский**) kapan saja.                                                                                                                                                                                                                                                                                             |
| **2. Saring prospek konter potensial**        | `/id/admin/visits`                   | Gabungkan filter cepat **`150+ unit/bulan`** dan **`Tanpa cicilan`** untuk menemukan toko beromzet tinggi yang masih melayani **Tunai / QRIS** saja. Peta, KPI, daftar, dan ekspor CSV menggunakan **laporan terakhir tiap toko** serta mengecualikan toko berstatus `Belum tahu` (aturan penyaringan awal, bukan proyeksi permintaan). Gunakan **Filter -> Tanpa layanan** untuk mencari konter yang belum memiliki penyedia cicilan tertentu. |
| **3. Tinjau bukti & selisih kunjungan ulang** | `/id/admin/visits?visit=<id>`        | Klik baris toko atau pin peta untuk melihat perubahan penjualan dibanding laporan sebelumnya, foto etalase ukuran penuh, pemutaran audio _streaming_ (`HTTP 206`) beserta status persetujuan penjual, jarak verifikasi PostGIS, dan tombol status tinjauan.                                                                                                                                                                                     |
| **4. Input kunjungan & tambah kota baru**     | `/id/visit/new` & `/id/admin/geo`    | Dari ponsel, aktifkan filter **`Belum dikunjungi tim`**, buka rute navigasi ke toko, hitung omzet lewat mode **`Per hari × 30`**, dikte catatan suara, atau uji pemulihan draf saat sinyal terputus. Di **`Negara & kota`**, tambahkan negara, kota (lewat tautan Google Maps), dan layanan cicilan lokal tanpa _deploy_ ulang.                                                                                                                 |

---

## Tur Visual Produk

### 1. Formulir Kunjungan Lapangan 3 Langkah (`/[locale]/visit/new`)

Dibangun di atas elemen HTML asli (target sentuh `52px`, ukuran huruf input `16px` agar Safari iOS tidak melakukan _auto-zoom_, serta papan ketik angka `inputMode="numeric"`) sehingga tim lapangan dapat menyelesaikan laporan konter dengan satu tangan dalam 60–90 detik.

![Formulir Kunjungan Lapangan 3 Langkah](./docs/assets/mobile-wizard-flow.png)

- **Langkah 1 — Toko & cakupan tim:** Cari toko berdasarkan nama konter, mal/ITC, lantai, atau nomor kios yang diurutkan otomatis menurut jarak GPS terdekat. Saring ke **toko yang belum dikunjungi tim** dan buka petunjuk arah langsung. Saat menambah toko baru, pilih titik di peta interaktif, tempel tautan penuh/pendek Google Maps, atau ambil GPS perangkat — dilengkapi pemeriksaan radius kota 150 km dan peringatan duplikat nama dalam radius 100 m.
- **Langkah 2 — Merek, hitungan harian & layanan cicilan:** Pilih merek HP (termasuk input merek tambahan), masukkan penjualan bulanan atau gunakan kalkulator **`Per hari × 30`**, ketuk tombol porsi cepat (`0%`–`50%`), pilih status eksplisit **`Ada cicilan` / `Tunai / QRIS` / `Belum tahu`**, dan centang layanan PayLater, multifinance, Finance+, atau kartu kredit `0%` EDC sesuai negara.
- **Langkah 3 — Foto terkompresi, dikte catatan & audio sesuai UU PDP:** Ambil foto dari kamera atau galeri dengan kompresi JPEG di sisi klien (`<= 1600px`), gunakan fitur **Dikte catatan** (_Speech-to-Text_ `id-ID`, `en-US`, `ru-RU`), atau lampirkan rekaman suara / tautan `https://` opsional setelah mencatat persetujuan lisan penjual.

### 2. Prioritas Laporan Terakhir, Perbandingan Kunjungan & Peta (`/[locale]/admin/visits`)

Peta vektor MapLibre GL JS + OpenFreeMap menyesuaikan tinggi layar desktop sementara daftar hasil digulir secara terpisah. Toko yang sudah dikunjungi tampil dengan pin berwarna dan lencana jumlah laporan; target toko yang belum dikunjungi tampil sebagai cincin kosong (`○`).

![Panel Detail Kunjungan & Perbandingan Laporan Sebelumnya](./docs/assets/admin-evidence-drawer.png)

### 3. Pengelolaan Negara, Kota & Layanan Cicilan Tanpa Kode (`/[locale]/admin/geo`)

Admin mengelola negara dan kota dalam tiga bahasa (`ID` / `EN` / `RU`), menempel koordinat dari tautan Google Maps, mengatur zona waktu IANA (`Asia/Jakarta`), menyesuaikan katalog penyedia cicilan lokal, serta mengarsipkan wilayah tanpa menghapus riwayat kunjungan.

![Pengelolaan Negara, Kota & Layanan Cicilan Tanpa Kode](./docs/assets/admin-zero-code-geo.png)

---

## Detail Lapangan & Penyesuaian Pasar Jakarta

Operasional lapangan sering terhambat oleh detail kecil di dalam pusat perbelanjaan. Berikut penyesuaian nyata yang diterapkan di Outlet Scout:

| Aspek                                        | Realitas Lapangan di Jakarta                                                                                                                             | Solusi di Outlet Scout                                                                                                                                                                                                                                                                 |
| :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Hitungan penjualan konter**                | Penjaga toko atau _owner_ di `ITC Roxy Mas` dan `Mall Ambasador` umumnya menyebut penjualan harian (`5–8 unit/hari`), bukan total bulanan.               | Mode **`Per hari × 30`** langsung mengonversi rata-rata harian ke angka bulanan (`6 / hari × 30 = 180 unit/bln`), dilengkapi tombol porsi cicilan cepat (`0%`–`50%`).                                                                                                                  |
| **Pemisahan `Tunai / QRIS` vs `Belum tahu`** | Menganggap "belum sempat bertanya" sama dengan "tidak punya mitra cicilan" akan mengotori daftar prospek akuisisi.                                       | Tersedia tiga status tegas: **`Ada cicilan`**, **`Tunai / QRIS`**, dan **`Belum tahu`**. Hanya toko terkonfirmasi `Tunai / QRIS` yang masuk ke filter prospek **`Tanpa cicilan`**.                                                                                                     |
| **Katalog pembiayaan sesuai OJK**            | Pembiayaan HP di Indonesia mencakup aplikasi PayLater, _leasing_ multifinance, pembiayaan pengunci perangkat, dan cicilan kartu `0%` EDC.                | Menyertakan **18 layanan aktif yang relevan dengan pasar OJK** (`Kredivo`, `SPayLater`, `Akulaku`, `Indodana`, `Home Credit`, `FIFGROUP Spektra`, `KreditPlus`, `Samsung Finance+`, `PayJoy`, `Cicilan Kartu Kredit 0%`, dll.) yang dapat diedit per negara.                           |
| **Pusat grosir bertingkat (`ITC`)**          | Puluhan kios HP di `ITC Kuningan` atau `ITC Cempaka Mas` berbagi satu titik koordinat gedung yang sama di lantai berbeda.                                | Data toko menyimpan mal, lantai, dan nomor unit (`Lantai Dasar · 86`) yang dapat dicari sekaligus. Peringatan radius 100 m mengingatkan pemeriksaan lantai/kios untuk nama serupa tanpa memblokir kios tetangga yang valid.                                                            |
| **Sinyal hilang di gedung beton**            | Lantai bawah mal sering kehilangan sinyal seluler, dan _browser_ ponsel kerap memuat ulang tab saat kamera dibuka.                                       | Isian formulir tersimpan otomatis di `localStorage`, sedangkan _file_ biner `Blob` foto dan suara disimpan di **IndexedDB**. Saat kembali _online_, media terunggah dan `POST /api/visits` terkirim ulang secara idempoten (`clientSubmissionId`).                                     |
| **Pantulan GPS di dalam mal (bonus)**        | Struktur beton menggeser titik GPS ponsel sejauh 80–300 m. Pemblokiran keras akan membuat laporan valid gagal dikirim.                                   | Pemanasan `watchPosition` di perangkat + perhitungan PostGIS `ST_Distance` memberi label (`Dekat <= 100 m`, `Jauh > 500 m`, `GPS lemah`, `Tanpa GPS`) sebagai **sinyal tinjauan bagi manajer**, bukan penghalang kirim.                                                                |
| **Kunjungan ulang & validitas prospek**      | Jika konter tunai sudah bergabung dengan mitra PayLater pada kunjungan berikutnya, laporan lama tidak boleh terus memunculkannya sebagai prospek kosong. | KPI, peta, ekspor CSV, dan filter cepat (`150+ unit/bulan`, `Tanpa cicilan`) selalu mengacu pada **laporan terakhir tiap toko**, disertai hitungan selisih unit dibanding laporan sebelumnya.                                                                                          |
| **Kepatuhan privasi (`UU PDP`)**             | Perekaman suara tanpa izin melanggar **UU Pelindungan Data Pribadi No. 27 Tahun 2022** dan merusak kepercayaan pemilik konter.                           | Panduan foto melarang pemotretan wajah/KTP; catatan suara bersifat opsional, tertutup secara bawaan, dan wajib melewati naskah pemberitahuan serta centang persetujuan penjual, dilengkapi penghapusan media tertunda (`DELETE /api/media/[id]`) serta fitur dikte suara agen sendiri. |
| **Keamanan berkas & ekspor CSV**             | _Endpoint_ unggah media, pembuka tautan pendek, dan ekspor CSV rentan terhadap manipulasi input.                                                         | Server memvalidasi _magic bytes_ biner + SHA-256 (`nosniff`, _streaming_ `HTTP 206`), membatasi domain HTTPS Google Maps untuk mencegah SSRF, dan menetralkan awalan rumus _spreadsheet_ (`=`, `+`, `-`, `@`) pada CSV UTF-8 BOM.                                                      |

---

## Arsitektur & Struktur Proyek

```mermaid
flowchart LR
    Phone["Browser Ponsel Agen\n(localStorage + IndexedDB Blobs)"]
    Admin["Konsol Admin\n(MapLibre GL + Filter Prospek)"]
    App["Next.js 16 Standalone\n(Lapisan FSD · Route Handlers)"]
    DB[("PostgreSQL 17 + PostGIS 3.5\n(Drizzle ORM · Indeks GiST)")]
    Media[("Port Penyimpanan Media\n(Docker Volume · HTTP 206 Range)")]
    TG["Telegram OAuth\n(Server HMAC-SHA256)"]

    Phone -->|"HTTPS"| App
    Admin -->|"HTTPS"| App
    App -->|"SQL & ST_Distance"| DB
    App -->|"Media Terverifikasi"| Media
    Phone -.->|"Redirect Sign-In"| TG
```

### Tumpukan Teknologi (_Stack_)

- **Aplikasi:** Next.js 16 (App Router, `standalone`), React 19, TypeScript (`strict`, `noUncheckedIndexedAccess`), Tailwind CSS v4, `next-intl` (`en` / `id` / `ru`)
- **Arsitektur UI:** Feature-Sliced Design yang ditegakkan oleh **Steiger**, komponen HTML asli tanpa pustaka _headless_ di `src/shared/ui` ([ADR-0003](./docs/decisions/0003-native-html-components.md)), tipografi `Onest`, ikon `lucide-react`
- **Peta & Data Spasial:** MapLibre GL JS + ubin vektor OpenFreeMap ([ADR-0006](./docs/decisions/0006-maplibre-openfreemap.md)), PostgreSQL 17 + PostGIS 3.5 (`geometry(Point, 4326)`), Drizzle ORM
- **Autentikasi & Media:** _Redirect_ Telegram OAuth dengan verifikasi tanda tangan HMAC-SHA256 lokal dan sesi basis data ([ADR-0007](./docs/decisions/0007-telegram-login-db-sessions.md)), port penyimpanan media (`src/shared/storage`, [ADR-0008](./docs/decisions/0008-media-storage-port.md))
- **Kualitas & Rilis:** Biome 2, Steiger, Knip, Vitest + Testing Library, Playwright + `@axe-core/playwright`, Lighthouse CI, Gitleaks, CodeQL, Lefthook, Docker + _auto-deploy_ GitHub Actions dengan pemeriksaan `/api/ready` dan _rollback_ otomatis

### Struktur Direktori (FSD)

```text
app/                 # Route tipis Next.js App Router dan API Route Handlers
pages/               # Penanda pencegah bentrok dengan Pages Router lama
scripts/             # Skrip bantu build (penyalinan CSP worker MapLibre v6)
src/
├── app/             # Gaya global, token Tailwind v4 @theme, provider, konfigurasi i18n
├── pages/           # Komposisi layar penuh (sign-in, home, visit-new, visit-detail, admin-*)
├── widgets/         # Blok UI gabungan (admin-shell, visits-map dengan Error Boundary)
├── features/        # Interaksi bisnis (submit-visit, manage-geo, manage-team, review-visit, auth-*)
├── entities/        # Model domain, skema Zod, dan query server (geo, outlet, visit, media, user, session)
└── shared/          # UI kit HTML asli (ui/), skema & seed DB (db/), storage/, i18n/, lib/, config/
drizzle/             # Migrasi SQL (termasuk ekstensi PostGIS & indeks spasial)
docs/                # Panduan arsitektur (docs/architecture/) dan catatan ADR (docs/decisions/)
deploy/              # Konfigurasi Compose produksi dan skrip rilis dengan healthcheck
```

Panduan teknis lengkap (Bahasa Inggris): [Arsitektur Sistem](./docs/architecture/README.md) · [Peta FSD](./docs/architecture/fsd.md) · [Autentikasi & Sesi](./docs/architecture/auth.md) · [Sistem UI Native](./docs/architecture/ui.md) · [Ketahanan Offline](./docs/architecture/resilience.md) · [Gerbang Kualitas](./docs/architecture/quality.md) · [ADR 0001–0008](./docs/decisions/)

---

## Data Pilot Jakarta (10 Toko Smartphone Nyata)

Saat aplikasi dijalankan, migrasi PostGIS dan pengisian data awal yang idempoten (`onConflictDoNothing`, tanpa menimpa perubahan admin) menyiapkan **16 merek smartphone**, **18 layanan pembiayaan Indonesia**, serta **10 toko smartphone nyata di Jakarta** yang mewakili mal kelas A dan pusat grosir elektronik `ITC`:

| #   | Nama Toko                                                                                                | Mal / Pusat Grosir              | Lantai & Unit         | Format                              |
| :-- | :------------------------------------------------------------------------------------------------------- | :------------------------------ | :-------------------- | :---------------------------------- |
| 1   | **Erafone Grand Indonesia**                                                                              | Grand Indonesia East Mall       | `3A · 22`             | Flagship multibrand                 |
| 2   | **iBox Mall Kota Kasablanka**                                                                            | Mall Kota Kasablanka            | `UG · 36–38`          | Reseller resmi Apple                |
| 3   | **Digimap Pondok Indah Mall 2**                                                                          | Pondok Indah Mall 2             | `GF`                  | Reseller resmi Apple                |
| 4   | **Erafone Central Park**                                                                                 | Central Park Mall               | `1 · 102`             | Multibrand mal                      |
| 5   | [**Samsung Experience Store Mall Kelapa Gading 3**](https://www.samsung.com/id/offer/online-to-offline/) | Summarecon Mall Kelapa Gading 3 | `—`                   | Flagship resmi OEM                  |
| 6   | **Xiaomi Authorized Store AEON Mall Jakarta Garden City**                                                | AEON Mall Jakarta Garden City   | `GF · G-32`           | Toko resmi OEM                      |
| 7   | **Sumber Roxy**                                                                                          | ITC Roxy Mas                    | `Lantai Dasar · 86`   | Kios pusat grosir ITC               |
| 8   | **Maujual - Mall Ambasador**                                                                             | Mall Ambasador                  | `Lantai 3 · 5`        | Ritel & tukar tambah mal elektronik |
| 9   | **Jakarta Gadget**                                                                                       | ITC Kuningan                    | `3 (Jembatan 2) · 42` | Konter multibrand jembatan ITC      |
| 10  | **Sentra Ponsel - ITC Cempaka Mas**                                                                      | ITC Cempaka Mas Mega Grosir     | `4 · Blok A No. 7–8`  | Konter pasar massal ITC             |

---

## Menjalankan Secara Lokal & Pemeriksaan Kualitas

### Langkah Cepat

1. Salin templat variabel lingkungan dan isi kredensial PostgreSQL serta bot Telegram:

   ```bash
   cp .env.example .env
   ```
2. Jalankan PostgreSQL 17 dengan PostGIS (`postgis/postgis:17-3.5-alpine`) sesuai `DATABASE_URL`.
3. Pasang dependensi dan jalankan server pengembangan (migrasi PostGIS dan data awal Jakarta berjalan otomatis):

   ```bash
   pnpm install
   pnpm dev
   ```

### Perintah Verifikasi

| Perintah        | Yang diverifikasi                                                                                                                                                                                                                                                                   |
| :-------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm check`    | **Biome 2** (_lint_ & format), **TypeScript** (`tsc --noEmit`), **Steiger** (batas lapisan FSD), **Knip** (kode/dependensi tak terpakai), serta pengujian unit **Vitest**                                                                                                           |
| `pnpm test:e2e` | **Playwright + `@axe-core/playwright`** di 4 ukuran layar (`360×740`, `390×844`, iPad Mini, `1440×900`) dan 3 bahasa (`en`, `id`, `ru`): bebas luapan horizontal, area sentuh `>= 44×44 px`, aksesibilitas, pemulihan media _offline_, serta pembaruan prospek saat kunjungan ulang |
| `pnpm lhci`     | Audit seluler **Lighthouse CI** terhadap _build_ produksi (`Performance >= 0.90`, `Accessibility >= 0.95`, `Best Practices >= 0.95`, `SEO >= 0.90`)                                                                                                                                 |
| `pnpm build`    | Menyalin _worker_ MapLibre dan membangun paket produksi _standalone_                                                                                                                                                                                                                |

Seluruh perubahan masuk melalui _branch_ terfokus dan Pull Request yang diverifikasi oleh CI (`quality`, `e2e`, `lighthouse`, `secrets`, `image`). Lihat [CONTRIBUTING.md](./CONTRIBUTING.md) untuk panduan kontribusi.

---

## Pembagian Peran (_Who Did What_)

[**Renat**](https://github.com/renat2006) merumuskan alur kerja operasional lapangan, pemetaan konteks ritel smartphone Indonesia, arah desain antarmuka (sistem desain Figma v2, kebijakan komponen HTML asli, dan tata letak tiga bahasa), keputusan arsitektur (ADR `0001`–`0008`), infrastruktur CI/CD dan _deployment_ VPS, serta pengujian penerimaan akhir di lingkungan produksi.

## Bagaimana AI Digunakan (_How AI Was Used_)

Pengembangan dijalankan berbasis spesifikasi dan pengujian otomatis, bukan pembuatan kode tanpa arah:

1. **Riset pasar & pembekuan arsitektur sebelum menulis kode:** Sesi riset terfokus memetakan format ritel HP di Jakarta (mal kelas A vs. pusat grosir bertingkat `ITC`), penyedia PayLater/multifinance/Finance+ yang terdaftar di OJK, kebiasaan konter menghitung penjualan harian (`Per hari × 30`), serta aturan persetujuan rekaman suara dalam `UU PDP No. 27/2022`. Seluruh keputusan dikunci dalam ADR (`docs/decisions/`) dan desain Figma v2 sebelum membangun _slice_ aplikasi.
2. **Implementasi didampingi audit buta (_blind audit_) independen:** Agen _coding_ AI mempercepat penulisan lapisan FSD, kueri spasial PostGIS, dan lokalisasi `EN` / `ID` / `RU`, sementara agen `Codex` terpisah menguji aplikasi produksi secara langsung tanpa konteks kode internal untuk menemukan celah UX, konflik filter, dan ketepatan prioritas kunjungan ulang.
3. **Gerbang verifikasi deterministik:** Setiap perubahan wajib lolos Biome, TypeScript ketat, Steiger FSD, Knip, Vitest, Lighthouse CI, dan skenario E2E Playwright + axe lintas ukuran layar — termasuk simulasi putus koneksi setelah memotret toko, pengiriman ulang idempoten, serta gugurnya prospek lama ketika laporan kunjungan terbaru menunjukkan layanan cicilan sudah aktif.
