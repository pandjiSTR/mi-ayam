# DECISIONS.md

Catatan keputusan teknis, asumsi, hasil verifikasi, dan daftar placeholder pemilik sesuai `PRD Website Pemesanan Mie Ayam Wonogiri.md`.

## Fase 1 — Fondasi & Toolchain

- **Package manager (`npm`)**: `pnpm` tidak terpasang di mesin ini (`npm 11.17.0`, `Node v25.9.0`), sehingga digunakan `npm` dengan `package-lock.json` dan versi dependensi dikunci eksak (tanpa `^`/`~`).
- **Aturan umur paket (<= 2 minggu per 14 Desember 2026)**: seluruh versi dependensi dipilih dengan tanggal rilis `<= 2026-11-30`:
  - `astro@5.18.2`, `@astrojs/react@4.4.2`, `@astrojs/sitemap@3.7.6`, `tailwindcss@4.3.5`, `@tailwindcss/vite@4.3.5`, `react@19.1.10`, `zod@4.6.7`, `nanostores@1.5.5`, `@nanostores/react@2.0.1`, `lucide-react@1.84.0`, `vitest@5.1.2`, `@playwright/test@1.65.1`, `typescript@5.9.3`.
- **shadcn/ui (`radix-nova`)**: diinisialisasi untuk Astro + Tailwind v4 memakai primitive `radix-ui@1.8.1` dan `vaul@1.1.2` + `sonner@2.0.8`. Komponen hasil CLI disesuaikan agar mengimpor `@/lib/utils` (menghapus paket `cn`) dan `sonner.tsx` di-hardcode `theme="light"` (menghapus `next-themes`, sesuai aturan tema terang saja).
- **ESLint 10 + Astro**: memakai `eslint-plugin-jsx-a11y-x@0.2.0` (fork kompatibel ESLint 10 yang didukung `peerOptional` `eslint-plugin-astro@3.2.3`) karena `eslint-plugin-jsx-a11y@6.10.2` hanya mendukung ESLint <= 9.
- **Palet brand & kontras WCAG AA**: seluruh pasangan warna PRD §5 diverifikasi memenuhi kontras >= 4,5:1 (`#2A1B17` di `#F5F0E6` = 14,59:1; `#FFFBF2` di `#C8102E` = 5,70:1; `#6B5B53` di `#EAE2D1` = 5,02:1; status buka `#166534` di `#DCFCE7` = 6,49:1; status tutup/peringatan `#92400E` di `#FEF3C7` = 6,37:1).
- **Skill & alat yang dipakai**: `shadcn`, `frontend-design`, `vitest-testing`, `playwright-cli`, dokumentasi resmi Astro (`docs.astro.build`) dan shadcn (`ui.shadcn.com/docs/installation/astro`).

## Fase 2 — Skema Data & Logika Bisnis

- Validasi `src/data/menu.json` dengan Zod v4 saat build (`src/lib/schema.ts`, `src/lib/menu.ts`); harga disimpan sebagai integer rupiah (`src/lib/pricing.ts`).
- Perhitungan jarak ongkir (`src/lib/delivery.ts`) memakai rumus Haversine × faktor koreksi `1.3` lalu dicocokkan ke tier `upToKm` hingga `maxRadiusKm`.
- Status buka/tutup (`src/lib/hours.ts`) selalu dihitung pada zona waktu `Asia/Jakarta` (WIB) lewat `Intl.DateTimeFormat`, termasuk shift yang melewati tengah malam.

## Fase 3 & 4 — Sistem Desain, Kerangka, dan Halaman Statis

- **Tipografi & skala fluid**: memakai `Fraunces` (judul/brand) + `Plus Jakarta Sans` (teks UI/angka `tabular-nums`) dengan `clamp()` untuk hero, heading, dan lead text; seluruh warna mengacu token `@theme inline` di `src/styles/global.css`.
- **Optimasi bundel awal**: `Base.astro` hanya menyisipkan JSON `openingHours` ter-serialisasi agar Zod tidak ikut terbawa ke JS klien (menurunkan jumlah modul JS awal dari 138 menjadi 40 modul).
- **Verifikasi Playwright awal**: uji 5 lebar layar (`360`, `390`, `768`, `1024`, `1440` px) menemukan overflow `15 px` pada header di `360 px`; diperbaiki dengan ukuran brand/padding adaptif di `Header.astro` dan lebar foto `w-28` di `MenuCard.astro`. Setelah perbaikan, seluruh 6 tes e2e lulus tanpa scroll horizontal.

## Fase 5 — Pemesanan Interaktif

- **Satu pulau orkestrasi (`OrderWorkspace.tsx`, `client:idle`)**: dipasang sekali di `Base.astro` untuk melayani kartu menu di `/` dan `/menu` sekaligus header + bar keranjang bawah pada HP (`pb-[env(safe-area-inset-bottom)]`), termasuk antrean klik sebelum hidrasi (`window.__mawPendingAction`).
- **Overlay adaptif SSR-safe**: `ItemOptionModal.tsx` memakai `Drawer` (`< 768 px`) / `Dialog` (`>= 768 px`) dan `CartSheet.tsx` memakai `Sheet` bawah (`< 768 px`) / kanan (`>= 768 px`) via hook `useMediaQuery`.
- **Keamanan & pemulihan**: input user selalu di-encode lewat `encodeURIComponent` pada tautan `wa.me`, tidak ada `dangerouslySetInnerHTML`, keranjang tidak otomatis dihapus sebelum konfirmasi pengguna, dan tersedia tombol cadangan `Salin pesanan`.
- **Verifikasi e2e Fase 5**: 9 tes Playwright (termasuk alur lengkap HP `390 px`, desktop `1440 px`, batas radius antar, validasi fokus, dan rekonsiliasi `localStorage` item hilang) seluruhnya lulus.

## TODO — Data Pemilik (Masih Placeholder)

- [ ] Nomor WhatsApp toko resmi (`settings.whatsapp`, format `628...`)
- [ ] Alamat lengkap, koordinat (`lat`, `lng`), dan tautan Google Maps resmi (`settings.address`, `settings.location`)
- [ ] Jam operasional harian WIB (`settings.openingHours`)
- [ ] Daftar menu, harga, deskripsi, dan opsi sebenarnya (`src/data/menu.json`)
- [ ] Foto menu asli di `src/assets/menu/`
- [ ] Gambar QRIS dan daftar rekening bank / kebijakan COD (`settings.payment`)
- [ ] Logo brand (jika ada) dan domain produksi (`PUBLIC_SITE_URL`)
