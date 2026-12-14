# HANDOFF.md

Dokumen ringkas untuk agent berikutnya yang melanjutkan repo `mie-ayam`.

## Status Repo

- **Branch / Remote**: `main` -> `origin` (`https://github.com/pandjiSTR/mi-ayam.git`), commit terakhir `a496978`.
- **Progress PRD**: Semua fase 1–7 PRD selesai, plus audit lanjutan (`web-design-guidelines`, `performance-optimization`, `ui-ux-pro-max`, `tailwind-css-patterns`, `vercel-composition-patterns`).
- **Status verifikasi terakhir** (`a496978`):
  - `npm run format:check`, `npm run lint`, `npm run typecheck`: lulus (`0 errors`, `0 warnings`).
  - `npm test`: `7` file, `20` tes unit Vitest lulus.
  - `npm run build` & `npm run test:e2e`: lulus (`9` tes Playwright di `360`, `390`, `768`, `1024`, `1440` px).
  - Lighthouse mobile preset (`preview` lokal): `/` & `/menu` skor `100` (Perf, A11y, SEO, BP), CLS `0`, LCP `0.8 s` (`/`) & `1.0 s` (`/menu`).

## Peta File Utama

- `src/data/menu.json` — satu-satunya sumber data warung (profil, koordinat, tier ongkir, jam buka WIB, metode bayar, kategori, menu + opsi). Divalidasi Zod saat build.
- `src/lib/schema.ts`, `src/lib/menu.ts` — skema Zod v4 dan loader katalog (build-time only; **jangan** diimpor langsung ke React client agar Zod tidak ikut ke bundle klien).
- `src/lib/pricing.ts`, `src/lib/delivery.ts`, `src/lib/hours.ts`, `src/lib/whatsapp.ts`, `src/lib/cart.ts`, `src/lib/seo.ts` — logika bisnis inti (integer IDR, Haversine × 1.3 + tier ongkir, jam buka `Asia/Jakarta`, format & URL-encode `wa.me`, store `nanostores` + rekonsiliasi `localStorage`, JSON-LD `Restaurant`).
- `src/layouts/Base.astro` — layout bersama, preload font lokal (`src/assets/fonts/*.woff2`), JSON-LD, sinkronisasi status buka/tutup WIB, antrean klik pra-hidrasi (`window.__mawPendingAction`), dan mount tunggal `OrderWorkspace` (`client:idle`).
- `src/components/OrderWorkspace.tsx`, `ItemOptionModal.tsx`, `CartSheet.tsx` — island React 19 lazy-loaded (`Drawer`/`Dialog` dan `Sheet` bottom/right via `src/hooks/use-media-query.ts`).
- `src/styles/global.css` — token warna PRD §5 (`@theme inline`), `@font-face` lokal, `100dvh`, `prefers-reduced-motion`.
- `src/pages/index.astro`, `src/pages/menu.astro`, `src/pages/404.astro`, `src/pages/robots.txt.ts` — halaman statis.
- `vercel.json`, `.github/workflows/deploy-pages.yml`, `.env.example`, `astro.config.mjs` — konfigurasi deploy root (Vercel) & subpath (GitHub Pages via `PUBLIC_SITE_URL` & `PUBLIC_BASE_PATH`).
- `DECISIONS.md`, `README.md`, `AGENTS.md` — catatan keputusan teknis, panduan pemilik non-kode, dan aturan kerja repo.

## Aturan & Kendala Penting

1. **Static-only & scope lock**: dilarang menambah backend, DB, auth, admin UI, payment gateway, order tracking, atau dark mode.
2. **Keamanan & domain**:
   - Harga wajib integer rupiah (`Rp 15.000`).
   - Jam buka selalu pakai `Asia/Jakarta`.
   - Jangan gunakan `dangerouslySetInnerHTML` untuk input user; semua input `wa.me` wajib lewat `encodeURIComponent`.
   - Jaga kontras WCAG AA (`>= 4.5:1`), touch target `>= 44×44 px`, font input `>= 16 px`, `env(safe-area-inset-bottom)` di bar keranjang mobile.
   - Pastikan link/nav tetap aman untuk `PUBLIC_BASE_PATH` subpath (pakai `import.meta.env.BASE_URL`).
3. **Dependensi & quirk `npm 11`**:
   - Seluruh versi di `package.json` di-pin eksak (`<= 2026-11-30`).
   - `~/.npmrc` mesin ini punya `allow-scripts = ["9router"]` -> `npm install <pkg>` atau `npx shadcn add` bisa gagal `EALLOWSCRIPTS`. Jalankan dengan `$env:npm_config_allow_scripts=""` (PowerShell) bila menambah paket.
4. **Hati-hati mengubah UI**: setiap perubahan UI wajib dicek di Playwright (`360`, `390`, `768`, `1024`, `1440` px) agar nol overflow horizontal.

## Yang Belum Selesai (Menunggu Data Pemilik / Deploy)

- Ganti seluruh placeholder di `src/data/menu.json` (lihat checklist `TODO` di `DECISIONS.md` & `README.md`):
  - Nomor WhatsApp warung (`628...`), alamat resmi, koordinat `lat`/`lng`, tautan Google Maps.
  - Jam operasional harian WIB, daftar menu + harga + opsi nyata.
  - Foto menu asli di `src/assets/menu/` (lalu update mapping di `src/lib/menu-images.ts` jika nama file berubah).
  - Gambar QRIS asli (`public/images/qris.png`) & nomor rekening transfer, serta regenerate `public/og-preview.png` jika branding berubah.
- Set `PUBLIC_SITE_URL` (dan `PUBLIC_BASE_PATH` jika subpath) lalu aktifkan deploy di Vercel atau GitHub Pages (`Settings -> Pages -> GitHub Actions`).

## Perintah Kerja

```powershell
npm run dev           # dev server Astro
npm run format:check  # cek Prettier
npm run lint          # ESLint (astro + jsx-a11y-x + ts strict)
npm run typecheck     # astro check && tsc --noEmit
npm test              # Vitest unit tests
npm run build         # build static ke dist/ + validasi Zod
npm run test:e2e      # Playwright e2e terhadap npm run preview
```
