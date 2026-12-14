# PRD: Website Pemesanan Mie Ayam Wonogiri

Dokumen untuk AI agent coding. Versi 1.0, 14 Desember 2026.

## 1. Ringkasan

Bangun website pemesanan untuk satu brand, **Mie Ayam Wonogiri**. Pembeli melihat menu, memilih porsi dan topping, memasukkan ke keranjang, lalu mengirim pesanan ke **WhatsApp toko** lewat tautan `wa.me`. Tidak ada backend, database, login, atau panel admin. Situs sepenuhnya statis dan di-deploy gratis ke Vercel atau GitHub Pages.

Tujuan utama: **cepat dibuka di HP lewat jaringan seluler, mudah ditemukan di Google, dan memesan selesai dalam kurang dari 1 menit.** Mayoritas pembeli memakai HP, jadi desain dikerjakan **mobile-first**, lalu diperluas rapi ke tablet dan desktop.

Agent yang mengerjakan dokumen ini **menentukan sendiri desain visual dan detail teknis** di dalam batasan yang tertulis di sini. Catat setiap asumsi dan keputusan penting di `DECISIONS.md`.

## 2. Tujuan dan non-tujuan

**Tujuan**

- Menampilkan menu dengan foto, harga, dan status ketersediaan harian.
- Memilih opsi (porsi, topping, level pedas), jumlah, dan catatan per item.
- Tiga cara terima pesanan: antar, ambil di tempat, makan di tempat.
- Ongkir antar dihitung otomatis dari jarak, dengan batas radius.
- Menampilkan status buka/tutup berdasarkan jam operasional (WIB).
- Merangkum pesanan menjadi pesan WhatsApp yang rapi.
- SEO lokal yang baik (muncul di pencarian 'mie ayam' di sekitar lokasi).

**Non-tujuan (jangan dibangun)**

- Backend, database, autentikasi, dashboard admin, payment gateway, pelacakan pesanan, verifikasi bayar otomatis, multi-bahasa, multi-toko.
- Menu dan harga diubah dengan mengedit satu berkas data, bukan lewat UI admin.

## 3. Referensi

- Repo referensi logika: https://github.com/pandjiSTR/Tokoku. **Baca hanya untuk logikanya**: uang sebagai integer rupiah, ongkir antar berbasis jarak (Haversine dikali faktor koreksi 1,3, tier harga, radius maksimum), dan pesan WhatsApp otomatis. Jangan menyalin arsitekturnya (Next.js, Supabase, RLS, multi-tenant).
- Konsep visual awal (desktop saja, **tidak mengikat**): https://claude.ai/artifact/1PcGdPD2UffaX8b7Hmw8SV. Boleh dijadikan inspirasi alur, bukan acuan tampilan.

## 4. Stack (wajib kecuali ada alasan kuat yang dicatat)

| Bagian          | Pilihan                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Framework       | **Astro 5** + TypeScript strict, output statis                                                                            |
| Interaksi       | **React 19 islands** (`@astrojs/react`), dimuat hanya di bagian interaktif (`client:visible` atau `client:idle`)          |
| Styling         | **Tailwind CSS v4**                                                                                                       |
| Komponen UI     | **shadcn/ui**: Dialog, Drawer, Sheet, Tabs atau ToggleGroup, Button, Badge, Input, Textarea, RadioGroup, Checkbox, Sonner |
| State keranjang | **nanostores** dengan persistensi `localStorage`, dipakai bersama antar island                                            |
| Data            | `src/data/menu.json` divalidasi **Zod** saat build, sehingga salah ketik harga atau opsi menggagalkan build               |
| Gambar          | `astro:assets` (WebP/AVIF, `srcset`, lazy loading)                                                                        |
| SEO             | `@astrojs/sitemap`, meta Open Graph, JSON-LD `Restaurant`                                                                 |
| Tes             | **Vitest** (logika) dan **Playwright** (alur e2e dan screenshot responsif)                                                |
| Deploy          | **Vercel** (utama), GitHub Pages sebagai alternatif (atur `site` dan `base` lewat env)                                    |

Aturan stack:

- Verifikasi panduan resmi setup shadcn untuk Astro dan Tailwind v4 sebelum menginstal. Jangan menebak konfigurasi.
- Kunci versi dependensi, dan hindari versi yang baru dirilis kurang dari 2 minggu.
- Tidak ada library peta, state manager lain, atau CSS framework tambahan tanpa alasan tercatat.
- Bagian statis (hero, info, footer) ditulis sebagai komponen `.astro`, bukan React.

## 5. Identitas brand

Palet wajib (token CSS di Tailwind v4 `@theme`, tema terang saja, tanpa dark mode):

| Peran                                                         | Hex       |
| ------------------------------------------------------------- | --------- |
| Background (putih tulang)                                     | `#F5F0E6` |
| Card / popover                                                | `#FFFCF5` |
| Primary (merah)                                               | `#C8102E` |
| Teks di atas primary                                          | `#FFFBF2` |
| Foreground                                                    | `#2A1B17` |
| Muted / secondary                                             | `#EAE2D1` |
| Muted foreground                                              | `#6B5B53` |
| Border / input                                                | `#DDD2BC` |
| Destructive (merah marun, agar tidak tertukar dengan primary) | `#5C0A14` |

Status memakai warna non-merah: hijau untuk sukses atau tersedia, amber untuk peringatan. Semua pasangan teks dan latar minimal **kontras WCAG AA (4,5:1)**; periksa dan perbaiki bila ada yang gagal.

## 6. Arahan desain (agent yang memutuskan)

Skill **design-taste-frontend** (bagian 17) adalah skill desain utama proyek ini. Untuk tipografi, layout, komposisi, dan gerak, ikuti arahannya lebih dulu dari daftar di bawah. Palet brand (bagian 5), aturan responsif (bagian 7), dan aksesibilitas (bagian 11) tetap tidak boleh ditimpa.

- Rancang sistem desain kecil dulu: token warna, skala tipografi, spacing, radius, dan elevasi. Catat di `DECISIONS.md`.
- Pilih tipografi yang punya karakter untuk warung makan (dua keluarga font paling banyak, self-host atau Google Fonts dengan `display=swap`). Hindari tampilan template generik: jangan memakai semua default shadcn apa adanya, dan jangan mengulang kartu identik dengan bayangan abu yang sama di semua tempat.
- Hero harus langsung menampilkan hal yang paling khas: mangkuk mie ayam, status buka/tutup, dan tombol pesan. Satu elemen jadi 'momen' yang diingat, sisanya tenang dan rapi.
- Foto menu belum tersedia. Pakai placeholder yang tetap enak dilihat (bidang warna dengan rasio tetap, atau ilustrasi SVG sederhana), dan buat penggantiannya cukup dengan menaruh berkas di `src/assets/menu/`.
- Ikon: satu keluarga ikon dengan stroke tipis dan konsisten. Tanpa emoji sebagai ikon.
- Gerak: seperlunya. Satu animasi masuk di hero, dan transisi yang menjawab aksi pengguna (buka drawer, tambah ke keranjang). Hormati `prefers-reduced-motion`. Animasi hanya `transform` dan `opacity`.
- Salinan teks berbahasa Indonesia yang ramah dan lugas. Tombol berisi kata kerja jelas, misalnya 'Tambah ke keranjang' dan 'Pesan lewat WhatsApp'.

## 7. Responsif dan dinamis (wajib, bagian paling penting)

**Prinsip:** desain dan kode dimulai dari layar 360 px lalu naik. Setiap tampilan harus terlihat **sengaja dirancang** di HP dan di desktop, bukan sekadar diperkecil atau diperbesar.

| Breakpoint           | Perilaku                                                                       |
| -------------------- | ------------------------------------------------------------------------------ |
| 360 px (minimum)     | Satu kolom, tanpa scroll horizontal, semua fungsi bisa dipakai                 |
| 390 px (acuan utama) | Menu 1 kolom kartu horizontal atau 2 kolom ringkas                             |
| 768 px               | Menu 2 sampai 3 kolom, layout hero mulai dua kolom                             |
| 1024 px              | Menu 3 kolom, navigasi penuh                                                   |
| 1280 px ke atas      | Kontainer maksimal 1280 px, ruang kosong rapi, keranjang sebagai panel samping |

Aturan teknis:

- **Tipografi dan spacing fluid** dengan `clamp()`. Tidak ada ukuran font tetap yang pecah di layar kecil atau terlalu kecil di layar besar.
- **Pola komponen adaptif:**
  - Pilihan opsi menu: **Drawer dari bawah di HP**, **Dialog di tengah di desktop**.
  - Keranjang: **Sheet layar penuh atau dari bawah di HP**, **Sheet dari kanan di desktop**.
  - Tab kategori: bisa digeser horizontal di HP, dan tetap terlihat (sticky) saat scroll.
- **Bar keranjang menempel di bawah layar pada HP**: jumlah item, total, tombol 'Lihat keranjang'. Hormati `env(safe-area-inset-bottom)` untuk iPhone.
- Pakai `min-height: 100dvh`, bukan `100vh`. Tidak ada `100vh` yang membuat bar alamat browser HP menutupi konten.
- Area sentuh minimal **44 x 44 px**. Jarak antar elemen interaktif cukup. Hover hanya peningkat tampilan, bukan satu-satunya cara memakai fitur.
- Gambar menyimpan rasio (`aspect-ratio`) untuk mencegah layout bergeser. Gambar hero dimuat prioritas, sisanya lazy.
- Input memakai `inputmode` dan `autocomplete` yang tepat (nomor WhatsApp, nama, alamat). Ukuran font input minimal 16 px agar iOS tidak zoom otomatis.
- Komponen yang bergantung pada ukuran layar (Drawer atau Dialog) memakai hook media query yang **aman untuk SSR** agar tidak menimbulkan hydration mismatch.
- Uji di jendela 360, 390, 768, 1024, dan 1440 px. Tidak boleh ada teks terpotong, elemen menumpuk, atau scroll horizontal.

## 8. Struktur halaman

| Rute    | Isi                                                                                                                                    |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `/`     | Hero dengan status buka/tutup, tiga cara terima pesanan, menu unggulan, cara pesan, lokasi dan jam buka, footer dengan tombol WhatsApp |
| `/menu` | Seluruh menu dengan filter kategori, kartu menu, status 'Habis hari ini'                                                               |
| `/404`  | Halaman tidak ditemukan dengan tautan balik ke menu                                                                                    |

Keranjang dan pilihan opsi menu adalah **overlay** (Sheet dan Drawer/Dialog), bukan halaman terpisah. Boleh menambahkan tautan langsung ke item lewat hash (`/menu#mie-ayam-bakso`) bila mudah.

## 9. Model data (`src/data/menu.json`)

Skema Zod yang menjadi sumber kebenaran. Minimal:

- `settings`
  - `name`, `whatsapp` (format internasional tanpa plus, contoh `6281234567890`), `address`
  - `openingHours`: per hari, jam buka dan tutup, zona waktu `Asia/Jakarta`
  - `location`: `lat`, `lng`, tautan Google Maps
  - `fulfillment`: aktif atau tidaknya `delivery`, `pickup`, `dineIn`
  - `delivery`: `maxRadiusKm` (10), `correction` (1,3), `tiers` berupa daftar `{ upToKm, price }`
  - `payment`: path gambar QRIS, daftar rekening bank, apakah COD diizinkan untuk antar
- `categories`: `id`, `name`, urutan
- `items`
  - `id`, `slug`, `name`, `description`, `price` (**integer rupiah**), `category`, `image`, `available`, `featured`
  - `optionGroups`: `id`, `name`, `type` (`single` atau `multi`), `required`, `options` berupa `{ id, name, priceDelta }`

Data contoh untuk dibuat agent (harga hanya contoh, nanti diganti pemilik): Mie Ayam Original, Mie Ayam Bakso, Mie Ayam Pangsit, Mie Ayam Ceker, Bakso Urat, Es Teh Manis. Grup opsi: Porsi (Biasa, Jumbo), Topping (pangsit goreng, bakso, ceker), Level pedas (tidak pedas, sedang, pedas).

## 10. Kebutuhan fungsional

1. **Keranjang:** tambah, ubah jumlah, hapus, catatan per item, tersimpan di `localStorage`. Item yang sama dengan opsi berbeda adalah baris berbeda. Bila menu sudah tidak ada atau habis saat dimuat ulang, baris ditandai dan tidak bisa dipesan.
2. **Harga:** semua perhitungan **integer rupiah**, tanpa angka desimal. Format tampilan `Rp 15.000`. Fungsi hitung harga ada di satu modul dan diuji.
3. **Status buka/tutup:** dihitung di browser dari `openingHours` pada zona waktu WIB, tidak bergantung zona waktu perangkat. Saat tutup, tombol pesan dinonaktifkan dengan keterangan jam buka berikutnya (perilaku ini dapat dikonfigurasi di `settings`).
4. **Cara terima pesanan:**
   - _Antar:_ nama, nomor WhatsApp, alamat lengkap, dan titik lokasi. Titik lokasi diambil lewat tombol 'Gunakan lokasi saya' (Geolocation API) atau diisi manual dengan tautan Google Maps. Jarak dihitung **Haversine dikali faktor koreksi**, lalu dicocokkan ke tier harga. Di luar radius maksimum, pesanan antar diblokir dengan pesan jelas dan saran memilih ambil di tempat.
   - _Ambil di tempat:_ nama, nomor WhatsApp, perkiraan jam ambil.
   - _Makan di tempat:_ nama dan nomor meja.
5. **Pembayaran:** tampilkan gambar QRIS dan rekening dari `settings`. Pembeli diminta mengirim bukti bayar lewat chat WhatsApp. COD hanya untuk antar bila diaktifkan.
6. **Kirim ke WhatsApp:** susun pesan berisi nomor pesanan (dibuat di browser, misalnya `MAW-241214-A7K`), daftar item beserta opsi dan catatan, subtotal, ongkir, total, cara terima, dan data pemesan. Buka `https://wa.me/<nomor>?text=<pesan ter-encode>`. Sediakan tombol cadangan **'Salin pesanan'** untuk browser di dalam aplikasi yang memblokir tautan WhatsApp.
7. **Validasi form:** pesan kesalahan jelas dan berbahasa Indonesia, fokus pindah ke field yang salah, tidak menghilangkan isian saat gagal.
8. **Setelah kirim:** keranjang dikosongkan hanya setelah pengguna mengonfirmasi, supaya pesanan tidak hilang bila WhatsApp tidak terbuka.

Catatan privasi: karena situs statis, koordinat toko ikut terkirim ke browser. Itu wajar untuk warung dengan alamat publik, dan tidak boleh ada data pelanggan yang dikirim ke server mana pun.

## 11. Kebutuhan non-fungsional

- **Performa (uji pada profil mobile):** Lighthouse performance 90 ke atas, LCP di bawah 2,5 detik, CLS di bawah 0,1. JS awal yang dimuat tidak lebih dari kira-kira 100 KB gzip; hanya island yang diperlukan yang di-hydrate.
- **Aksesibilitas:** Lighthouse accessibility 95 ke atas, semua kontrol bisa dioperasikan dengan keyboard, fokus terlihat, label form benar, fokus terkunci di dalam Dialog, Drawer, dan Sheet, `lang="id"`.
- **SEO:** judul dan deskripsi unik per halaman, Open Graph dan gambar pratinjau untuk berbagi tautan di WhatsApp, `sitemap.xml`, `robots.txt`, JSON-LD `Restaurant` lengkap dengan alamat, koordinat, dan jam buka.
- **Kualitas kode:** TypeScript strict, ESLint, Prettier, tanpa `any` tanpa alasan, komponen kecil dan terpisah.
- **Keamanan:** semua teks dari pengguna di-encode sebelum masuk ke URL WhatsApp, tidak ada `dangerouslySetInnerHTML` dari input pengguna, tidak ada rahasia di repo.

## 12. Struktur repo yang disarankan

```
src/
  pages/ (index.astro, menu.astro, 404.astro)
  layouts/Base.astro
  components/ (bagian statis .astro dan island .tsx)
  components/ui/ (shadcn)
  data/menu.json
  lib/ (schema.ts, cart.ts, pricing.ts, delivery.ts, hours.ts, whatsapp.ts)
  assets/menu/
tests/ (unit/, e2e/)
DECISIONS.md
README.md
```

## 13. Rencana pengerjaan

Kerjakan berurutan. Setiap fase berakhir dengan commit kecil dan pemeriksaan yang disebutkan.

1. **Fondasi.** Inisialisasi Astro, React, Tailwind v4, shadcn, ESLint, Prettier, Vitest, Playwright. Pasang token brand. _Cek:_ `build` dan `typecheck` lulus.
2. **Data dan logika.** Skema Zod, `menu.json` contoh, modul `pricing`, `delivery`, `hours`, `whatsapp`, `cart`, lengkap dengan tes unit (batas radius, pembulatan, opsi wajib, jam buka lewat tengah malam, encoding pesan). _Cek:_ semua tes hijau.
3. **Sistem desain dan kerangka.** Tipografi, spacing, komponen dasar, navigasi, footer, layout responsif. _Cek:_ screenshot di 5 lebar layar, tanpa scroll horizontal.
4. **Halaman statis.** Beranda dan Menu dengan data nyata dari `menu.json`, status buka/tutup, filter kategori. _Cek:_ tampilan rapi di semua breakpoint.
5. **Pemesanan.** Drawer/Dialog opsi menu, keranjang, bar keranjang, form checkout tiga cara terima, ongkir, pembayaran, tombol WhatsApp dan 'Salin pesanan'. _Cek:_ tes e2e dari memilih menu sampai tautan WhatsApp yang benar, di viewport HP dan desktop.
6. **SEO, aksesibilitas, performa.** Meta, JSON-LD, sitemap, audit Lighthouse, perbaikan temuan. _Cek:_ target di bagian 11 tercapai, hasil dicatat di `DECISIONS.md`.
7. **Deploy dan dokumentasi.** Konfigurasi Vercel dan GitHub Pages, README (cara mengubah menu, harga, jam, nomor WA, QRIS, dan foto), daftar `TODO` data yang masih placeholder. _Cek:_ tautan pratinjau berjalan.

## 14. Definisi selesai

- Semua fase lulus pemeriksaannya, dan `build`, `typecheck`, `lint`, serta seluruh tes lulus.
- Alur lengkap bisa dijalankan di HP 390 px dan desktop 1440 px tanpa cacat tampilan.
- Pemilik bisa mengganti menu, harga, jam, nomor WhatsApp, QRIS, dan foto **hanya dengan mengedit berkas dan menaruh gambar**, sesuai README.
- Tidak ada data placeholder yang tersembunyi: semua yang belum asli tercantum di daftar `TODO`.

## 15. Masukan dari pemilik (belum tersedia, gunakan placeholder dulu)

- Nomor WhatsApp toko, alamat, koordinat, dan jam buka.
- Daftar menu, harga, dan opsi sebenarnya, plus foto.
- Gambar QRIS dan nomor rekening.
- Logo (bila ada) dan apakah ada lebih dari satu outlet.
- Domain yang akan dipakai.

## 16. Aturan kerja untuk agent

- Buat keputusan sendiri dalam batasan di atas, lalu catat di `DECISIONS.md`. Tanyakan hanya bila terblokir sama sekali.
- Baca dokumentasi resmi sebelum memakai library atau perintah yang belum pasti. Jangan mengarang API.
- Jalankan build dan tes setelah tiap fase, dan perbaiki sebelum lanjut.
- Jangan menambah fitur di luar dokumen ini. Bila ada ide yang bagus, tulis di `DECISIONS.md` sebagai usulan.

## 17. Skill dan MCP untuk agent

Pasang bagian ini di **Fase 1**, sebelum menulis kode. Daftar diambil dari [skills.sh](https://www.skills.sh/), [dokumentasi skill shadcn](https://ui.shadcn.com/docs/skills), [panduan Astro untuk AI](https://docs.astro.build/en/guides/build-with-ai/), dan [Playwright](https://playwright.dev), per 14 Desember 2026. Skill dan MCP adalah instruksi serta akses untuk agent, jadi baca dokumentasi dan `SKILL.md` tiap item sebelum memasang, dan pasang hanya dari sumber yang dikenal. Periksa halaman [Audits](https://www.skills.sh/audits) di skills.sh untuk skill pihak ketiga.

Perintah umum untuk skill: `npx skills add <owner/repo>`. Untuk memilih satu skill dari sebuah repo, ikuti [dokumentasi CLI skills.sh](https://www.skills.sh/docs/cli).

### Skill

| Skill                              | Sumber                                       | Dipakai untuk                                                                                                                                                                                                                                           | Prioritas  |
| ---------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| design-taste-frontend              | leonxlnx/taste-skill                         | Arah estetika untuk seluruh situs. Skill desain utama: untuk tipografi, layout, komposisi, dan gerak, arahannya didahulukan dari bagian 6. Yang tidak boleh ditimpa: palet brand (bagian 5), aturan responsif (bagian 7), dan aksesibilitas (bagian 11) | Utama      |
| shadcn                             | `npx skills add shadcn/ui`                   | Agent membaca `components.json`, alias, dan komponen terpasang sehingga kode shadcn benar sejak awal                                                                                                                                                    | Wajib      |
| frontend-design                    | anthropics/skills                            | Arahan desain yang khas dan tidak generik, relevan dengan bagian 6                                                                                                                                                                                      | Wajib      |
| playwright-best-practices          | currents-dev/playwright-best-practices-skill | Selector, fixture, isolasi tes, dan konfigurasi CI untuk tes e2e                                                                                                                                                                                        | Wajib      |
| verification-before-completion     | obra/superpowers                             | Memaksa pemeriksaan sebelum fase ditandai selesai                                                                                                                                                                                                       | Wajib      |
| test-driven-development            | obra/superpowers                             | Tes lebih dulu untuk modul harga, jarak, jam buka, dan pesan WhatsApp                                                                                                                                                                                   | Disarankan |
| webapp-testing                     | anthropics/skills                            | Pola tes unit, integrasi, dan e2e                                                                                                                                                                                                                       | Disarankan |
| web-design-guidelines              | vercel-labs/agent-skills                     | Peninjauan UI terhadap pedoman desain web; baca cakupannya dulu                                                                                                                                                                                         | Disarankan |
| vercel-react-best-practices        | vercel-labs/agent-skills                     | Praktik terbaik React untuk island                                                                                                                                                                                                                      | Disarankan |
| emil-design-eng, review-animations | emilkowalski/skills                          | Detail interaksi dan peninjauan animasi                                                                                                                                                                                                                 | Wajib      |
| find-skills                        | vercel-labs/skills                           | Mencari skill lain bila diperlukan                                                                                                                                                                                                                      | Wajib      |

Saat dokumen ini disusun, tidak ada skill khusus Astro atau SEO di skills.sh yang terverifikasi. Untuk Astro, andalkan Astro Docs MCP di bawah. Bila agent menemukan skill Astro atau SEO lain, periksa isinya dan hasil auditnya dulu, lalu catat di `DECISIONS.md`.

### MCP server

| MCP        | Cara pasang                                                                                                                                                   | Dipakai untuk                                                                                                | Prioritas |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------- |
| shadcn     | `npx shadcn@latest mcp init --client claude`, atau jalankan `npx shadcn@latest mcp`                                                                           | Mencari, menelusuri, dan memasang komponen dari registry shadcn                                              | Wajib     |
| Astro Docs | URL `https://mcp.docs.astro.build/mcp`, transport streamable HTTP; Claude Code: `claude mcp add --transport http astro-docs https://mcp.docs.astro.build/mcp` | Dokumentasi Astro terbaru, supaya agent tidak memakai API lama                                               | Wajib     |
| Playwright | `npx @playwright/mcp@latest`                                                                                                                                  | Agent membuka situs di browser, membaca snapshot halaman, dan memverifikasi tampilan di berbagai lebar layar | Wajib     |
| Context7   | Lihat dokumentasinya sebelum memasang                                                                                                                         | Dokumentasi library per versi (Tailwind, React, Zod, nanostores)                                             | Wajib     |

Contoh `.mcp.json` untuk Claude Code:

```json
{
  "mcpServers": {
    "shadcn": { "command": "npx", "args": ["shadcn@latest", "mcp"] },
    "playwright": { "command": "npx", "args": ["@playwright/mcp@latest"] },
    "astro-docs": { "type": "http", "url": "https://mcp.docs.astro.build/mcp" }
  }
}
```

Alternatif ringan untuk Playwright MCP: skill playwright-cli dari microsoft/playwright-cli, atau skill agent-browser dari vercel-labs/agent-browser. Pilih satu cara mengendalikan browser dan catat pilihannya.

### Aturan pemakaian

- Ragu soal API Astro, shadcn, atau Tailwind: tanyakan ke Astro Docs MCP atau shadcn MCP dan dokumentasi resminya, jangan menebak.
- Pasang komponen shadcn lewat MCP atau CLI, bukan menyalin manual.
- Di akhir setiap fase yang menyentuh UI, buka situs lewat Playwright pada lebar 360, 390, 768, 1024, dan 1440 px, ambil screenshot, lalu perbaiki teks terpotong, elemen menumpuk, dan scroll horizontal. Catat hasilnya di `DECISIONS.md`.
- Jalankan skill verification-before-completion sebelum menyatakan satu fase selesai.
- Jangan memberi MCP akses atau kredensial di luar kebutuhan proyek ini, dan jangan menaruh token di repo.
- Di `DECISIONS.md`, daftarkan skill dan MCP yang benar-benar dipakai beserta alasannya.
