# Mie Ayam Wonogiri — Website Pemesanan WhatsApp

Website statis untuk pemesanan **Mie Ayam Wonogiri** langsung lewat WhatsApp (tanpa backend, tanpa database, tanpa login). Dibangun dengan Astro 5, React 19 islands, Tailwind CSS v4, dan shadcn/ui.

## Fitur Utama

- **Katalog menu & opsi**: pilih porsi, topping tambahan, level pedas, dan catatan per item.
- **Status buka/tutup otomatis (WIB)**: dihitung di browser berdasarkan zona waktu `Asia/Jakarta`.
- **Tiga cara terima pesanan**:
  - **Antar**: hitung jarak otomatis (Haversine × 1,3) dari koordinat GPS atau tautan Google Maps, dengan blokir otomatis di luar radius 10 km.
  - **Ambil di Tempat**: isi nama, nomor WhatsApp, dan perkiraan jam ambil.
  - **Makan di Tempat**: isi nama dan nomor meja.
- **Pembayaran**: QRIS (gambar lokal), transfer rekening bank (tombol salin), dan COD (khusus antar bila diaktifkan).
- **Kirim ke WhatsApp & Salin Pesanan**: tautan `wa.me` ter-encode aman, tombol cadangan **Salin pesanan**, serta konfirmasi sebelum mengosongkan keranjang.

---

## Panduan Pemilik: Mengubah Data Warung & Menu

Pemilik dapat mengganti seluruh informasi warung, menu, harga, jam buka, nomor WhatsApp, QRIS, dan foto **cukup dengan mengedit file berikut** lalu push/deploy ulang. Setiap perubahan data akan divalidasi otomatis oleh Zod saat build.

### 1. Mengubah Nama Warung, Nomor WhatsApp, Alamat & Lokasi (`src/data/menu.json`)

Buka `src/data/menu.json` bagian `"settings"`:

- `"whatsapp"`: format internasional **tanpa `+` atau spasi**, contoh `"6281234567890"`.
- `"address"`: alamat lengkap warung.
- `"location"`: isi `"lat"`, `"lng"`, dan `"mapsUrl"` dari Google Maps warung.

### 2. Mengubah Jam Buka (`src/data/menu.json`)

Pada `"settings.openingHours.days"`, atur jam untuk `"mon"`, `"tue"`, `"wed"`, `"thu"`, `"fri"`, `"sat"`, `"sun"`:

- `"open"` dan `"close"` memakai format 24 jam `HH:mm` (WIB).
- Ubah `"closed": true` jika libur pada hari tersebut.
- `"disableOrderingWhenClosed": true` menonaktifkan tombol pesan saat warung tutup.

### 3. Mengubah Tarif Ongkir & Cara Terima (`src/data/menu.json`)

- `"settings.fulfillment"`: nyalakan/matikan `"delivery"`, `"pickup"`, atau `"dineIn"`.
- `"settings.delivery"`: atur `"maxRadiusKm"`, `"correction"` (default `1.3`), dan `"tiers"` (`upToKm` + `price` integer rupiah tanpa titik/koma).

### 4. Mengubah QRIS & Rekening Bank (`src/data/menu.json` + `public/images/`)

1. Simpan file gambar QRIS asli (`.png` / `.jpg` / `.webp`) ke folder `public/images/`, misalnya `public/images/qris-warung.png`.
2. Ubah `"settings.payment.qrisImage"` di `src/data/menu.json` menjadi `"/images/qris-warung.png"`.
3. Isi daftar rekening di `"settings.payment.banks"` (`bank`, `accountNumber`, `accountName`).

### 5. Mengubah Menu, Harga & Opsi (`src/data/menu.json`)

Pada array `"items"`:

- `"price"` dan `"priceDelta"` **wajib bilangan bulat rupiah** (contoh `15000`, bukan `15.000`).
- Ubah `"available": false` untuk menandai menu **Habis hari ini** tanpa menghapusnya.
- Ubah `"featured": true` untuk menampilkan menu di bagian unggulan beranda.
- `"optionGroups"` mendukung `"type": "single"` (pilih satu) dan `"type": "multi"` (centang lebih dari satu).

### 6. Mengganti Foto Menu (`src/assets/menu/`)

1. Siapkan foto asli (`.webp`, `.jpg`, `.jpeg`, atau `.png`, rasio 4:3 disarankan).
2. Simpan di `src/assets/menu/` dengan nama file sama persis dengan nilai `"image"` di `src/data/menu.json` (contoh: `mie-ayam-original.webp`).
3. Hapus file `.svg` placeholder lama dengan nama yang sama jika sudah diganti foto asli (`src/lib/menu-images.ts` memprioritaskan `.avif`, `.webp`, `.jpg`, `.jpeg`, `.png` di atas `.svg`).

---

## Perintah Pengembangan

```bash
npm install
npm run dev          # server lokal Astro
npm run build        # build statis ke dist/ (validasi Zod)
npm run preview      # pratinjau hasil build di http://127.0.0.1:4321
npm run typecheck    # astro check && tsc --noEmit
npm run lint         # eslint
npm run format:check # prettier check
npm test             # unit test Vitest
npm run test:e2e     # tes browser Playwright (360-1440px & alur checkout)
```

---

## Deploy

### Vercel (Utama)

1. Impor repo GitHub ke Vercel (preset framework: **Astro**, konfigurasi tersedia di `vercel.json`).
2. Tambahkan environment variable di Vercel Project Settings:
   - `PUBLIC_SITE_URL=https://domain-anda.com` (atau URL `.vercel.app` Anda)
   - `PUBLIC_BASE_PATH=/`
3. Deploy — setiap push ke `main` otomatis membangun versi baru.

### GitHub Pages (Cadangan)

Workflow tersedia di `.github/workflows/deploy-pages.yml`.

1. Buka **Settings → Pages** di repo GitHub, ubah **Source** menjadi **GitHub Actions**.
2. Push ke branch `main` — workflow otomatis mengisi `PUBLIC_SITE_URL` (`https://<user>.github.io`) dan `PUBLIC_BASE_PATH` (`/<nama-repo>`), lalu menerbitkan folder `dist/`.

---

## Daftar `TODO` — Data Pemilik yang Masih Placeholder

Sebelum dipromosikan ke pelanggan, lengkapi seluruh item berikut (lihat juga `DECISIONS.md`):

- [ ] Nomor WhatsApp toko resmi (`settings.whatsapp`)
- [ ] Alamat lengkap, koordinat (`lat`, `lng`), dan tautan Google Maps warung (`settings.address`, `settings.location`)
- [ ] Jam buka harian WIB (`settings.openingHours`)
- [ ] Daftar menu, harga, deskripsi, dan opsi sebenarnya (`src/data/menu.json`)
- [ ] Foto menu asli di `src/assets/menu/`
- [ ] Gambar QRIS di `public/images/` dan nomor rekening bank (`settings.payment`)
- [ ] Logo brand (jika ada) dan domain produksi (`PUBLIC_SITE_URL`)
