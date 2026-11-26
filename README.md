<p align="center">
  <img src="public/icon.svg" width="88" alt="Logo Nota" />
</p>

<h1 align="center">Nota</h1>

<p align="center">
  Platform pemesanan restoran: pesan dari meja, bawa pulang, atau reservasi, lalu bayar tanpa antre di kasir.<br />
  Proyek akhir mata kuliah <b>IF350 Software Engineering</b> · Universitas Multimedia Nusantara
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-17181c" />
  <img alt="Expo" src="https://img.shields.io/badge/Expo-SDK%2058-1f3fb8" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-1b7444" />
  <img alt="Payments" src="https://img.shields.io/badge/Midtrans-sandbox-6b5200" />
</p>

> **Mode uji.** Semua pembayaran berjalan di Midtrans **sandbox**; kode menolak kunci produksi. Tidak ada uang sungguhan yang ditarik.

---

## Daftar isi

- [Tentang](#tentang)
- [Fitur](#fitur)
- [Arsitektur](#arsitektur)
- [Teknologi](#teknologi)
- [Struktur repo](#struktur-repo)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Pengujian](#pengujian)
- [Deploy](#deploy)
- [Keamanan dan privasi](#keamanan-dan-privasi)
- [Dokumentasi](#dokumentasi)
- [Tim dan lisensi](#tim-dan-lisensi)

## Tentang

Nota adalah satu platform dengan **dua aplikasi**:

| Aplikasi | Untuk | Isi utama |
|---|---|---|
| **Nota** | Pelanggan | Jelajah restoran, pesan dine-in / bawa pulang, reservasi meja dengan deposit, bayar online, lacak status pesanan secara live |
| **Nota Resto** | Pemilik restoran | Setup restoran 3 langkah, kelola menu dan meja, terima dan proses pesanan, konfirmasi reservasi, ringkasan harian |

Keduanya tersedia sebagai **web (PWA)** dan **aplikasi Android native (Expo)**. Satu akun bisa dipakai di kedua aplikasi: pemilik restoran tetap bisa memesan sebagai pelanggan.

## Fitur

**Pelanggan**
- Jelajah dan cari restoran serta menu; status Buka/Tutup dan menu HABIS.
- Keranjang satu restoran dengan bar keranjang yang selalu terlihat.
- Dine-in (pilih meja) atau bawa pulang, catatan pesanan.
- Pembayaran QRIS, transfer bank (VA), e-wallet lewat Midtrans; maksimal 3 percobaan per pesanan.
- Reservasi: pilih tanggal (hari tutup ditandai), jam (slot penuh ditandai), jumlah orang; deposit dibayar dalam 15 menit atau batal otomatis; deposit otomatis memotong tagihan pesanan di hari yang sama.
- Notifikasi dan status pesanan/reservasi yang update otomatis (realtime).
- Akun: profil (nama, username, nomor HP opsional), ekspor data, hapus akun.

**Pemilik restoran**
- Wizard setup: profil dan jam buka → menu → meja.
- Menu dengan kategori, foto, harga, dan tombol HABIS; meja dengan kapasitas dan status aktif/bisa direservasi.
- Alur pesanan: baru → diproses → siap → selesai, atau batal dengan alasan (dana dikembalikan bila sudah dibayar).
- Konfirmasi reservasi dengan memilih meja yang muat.
- Pengaturan metode pembayaran, buka/tutup restoran, ringkasan omzet dan menu terlaris hari ini.
- Pelanggan tampil sebagai "Nama · @username" (email tidak pernah ditampilkan).

**Akun dan masuk**
- Email + kata sandi (dengan konfirmasi dan aturan kekuatan), kode verifikasi email, atau Google.
- Kode diketik langsung di aplikasi, jadi sesi tidak hilang karena pindah ke aplikasi email.
- Persetujuan Syarat/Privasi dan konfirmasi usia saat melengkapi profil.

## Arsitektur

```
             ┌──────────────── Next.js (Vercel) ────────────────┐
 Browser ───►│  App Router · Server Actions · Route Handlers     │
             │  /api/mobile/* (JSON, JWT Bearer)                 │──► Midtrans Snap (sandbox)
 Expo app ──►│  /api/payments/webhook  ◄── notifikasi bertanda    │◄── webhook bertanda tangan
             └───────────────┬──────────────────────────────────┘
                             │ supabase-js (JWT pengguna / service role di server)
             ┌───────────────▼──────────────────────────────────┐
             │ Supabase: Postgres + RLS · Auth · Realtime ·      │
             │ Storage (foto menu) · pg_cron (reservasi kedaluw.)│
             └──────────────────────────────────────────────────┘
```

- **Satu kode web, dua deployment.** Variabel `NEXT_PUBLIC_APP` menentukan apakah deployment menjadi aplikasi pelanggan atau pemilik (`proxy.ts` membatasi rute masing-masing).
- **Satu kode mobile, dua APK.** `APP_VARIANT` di `mobile/app.config.ts` menentukan nama, paket Android, dan skema link.
- **Database sebagai penjaga terakhir.** Harga, total, transisi status, aturan pembatalan, kuota slot reservasi, dan batas pemesanan ditegakkan di Postgres (RLS, trigger, fungsi), bukan hanya di UI.
- **Pembayaran.** Status tidak pernah dipercaya dari browser: webhook diverifikasi tanda tangannya, lalu status dibaca ulang dari Midtrans.

## Teknologi

| Lapisan | Teknologi |
|---|---|
| Web | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4 |
| Mobile | Expo SDK 58, Expo Router (native tabs), React Native, EAS Build & Update |
| Backend | Supabase: Postgres, Row Level Security, Auth, Realtime, Storage, pg_cron |
| Pembayaran | Midtrans Snap (sandbox) |
| Email | SMTP pihak ketiga melalui Supabase Auth |
| Hosting | Vercel (dua project dari satu repo) |
| Uji | Vitest, PGlite (Postgres di memori untuk uji database) |

Seluruh stack memakai paket gratis tanpa kartu kredit (lihat [`docs/FREE_STACK.md`](docs/FREE_STACK.md)).

## Struktur repo

```
nota/
├─ app/                  # Rute Next.js (pelanggan, owner/*, legal/*, api/*)
├─ components/           # UI kit (ui/), customer/, owner/, auth/
├─ lib/                  # Akses data, pembayaran, auth, format, util
├─ proxy.ts              # Penyegaran sesi + pemisahan dua aplikasi
├─ supabase/
│  ├─ migrations/        # Skema, RLS, trigger, fungsi (berurutan)
│  └─ tests/             # Uji database dengan PGlite
├─ mobile/               # Aplikasi Expo (Nota & Nota Resto)
│  ├─ src/app/           # Rute: (auth), (customer), owner
│  ├─ src/features/      # Logika per aplikasi
│  └─ src/components/    # UI kit mobile
├─ docs/                 # Struktur aplikasi, desain, matriks keterlacakan
└─ examples/             # Contoh laporan audit (sudah disamarkan)
```

## Menjalankan secara lokal

**Prasyarat:** Node.js 20+, akun Supabase (gratis), akun Midtrans sandbox.

### Web

```bash
npm install
cp .env.example .env.local   # lalu isi nilainya sendiri
npm run dev                  # http://localhost:3000
```

Variabel yang dibutuhkan (nama saja, isi milik masing-masing):

| Nama | Keterangan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Kunci publik Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Kunci server, **jangan pernah** di sisi klien |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION=false` | Hanya kunci sandbox (`SB-…`) yang diterima |
| `NEXT_PUBLIC_SITE_URL` | URL deployment, dipakai untuk tautan keluar |
| `NEXT_PUBLIC_APP` | `customer` atau `owner`; kosong = keduanya (dev lokal) |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Opsional, kontak di halaman legal |

Database: terapkan semua file di `supabase/migrations/` secara berurutan ke project Supabase, lalu (opsional) isi data contoh dengan `npm run seed`.

### Mobile

```bash
cd mobile
npm install
cp .env.example .env.local   # EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY, EXPO_PUBLIC_API_URL
npm run start:customer       # atau: npm run start:owner
```

Pindai QR dengan **Expo Go**. Masuk dengan Google hanya berfungsi di APK (bukan Expo Go). Hanya nilai **publik** yang boleh ada di `.env` mobile.

## Pengujian

```bash
npm run lint          # ESLint
npx tsc --noEmit      # Typecheck web
npm test              # Vitest: redirect aman, aturan kata sandi, deteksi tipe gambar, Midtrans
npm run test:db       # Uji database (PGlite): RLS, harga, status, reservasi, deposit, audit fixes
cd mobile && npx tsc --noEmit
```

Uji database menjalankan seluruh migrasi di Postgres dalam memori, lalu mencoba skenario nyata, termasuk serangan (melihat data orang lain, mengubah harga, jumlah negatif, menjadi owner lewat pendaftaran, memakai deposit dua kali).

## Deploy

**Web (Vercel):** buat dua project dari repo yang sama dengan env yang sama, bedakan `NEXT_PUBLIC_APP` (`customer` / `owner`) dan `NEXT_PUBLIC_SITE_URL`. Daftarkan kedua URL di Supabase Auth (Site URL dan Redirect URLs), dan URL webhook pembayaran di dashboard Midtrans sandbox.

**Mobile (EAS):**

```bash
cd mobile
npx eas-cli@latest build -p android --profile customer   # APK Nota
npx eas-cli@latest build -p android --profile owner      # APK Nota Resto
npm run update:customer                                  # kirim pembaruan JS tanpa build ulang
```

Daftarkan skema `nota://**` dan `notaresto://**` di Redirect URLs Supabase untuk masuk dengan Google di APK.

## Keamanan dan privasi

- Row Level Security di setiap tabel; kolom sensitif (peran, penghitung, nomor rekening) tidak bisa diubah atau dibaca langsung oleh klien.
- Kunci rahasia hanya di server; klien memakai kunci publik.
- Header keamanan (HSTS, anti-clickjacking, nosniff, Referrer-Policy, Permissions-Policy), redirect setelah login dibatasi ke rute sendiri.
- Unggahan foto dicek dari isi file (magic bytes) dan dibatasi ukurannya.
- Batas penyalahgunaan: 10 pesanan per 10 menit per akun, satu tagihan terbuka per pesanan/reservasi, satu reservasi aktif per hari per restoran.
- Halaman Kebijakan Privasi, Syarat Layanan, Refund, Cookie, ekspor data, dan hapus akun.

Ringkasan audit pra-rilis tersedia di [`examples/sample-report.md`](examples/sample-report.md). Menemukan celah keamanan? Jangan buka issue publik; hubungi pengelola secara pribadi.

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [`docs/APP_STRUCTURE.md`](docs/APP_STRUCTURE.md) | Struktur aplikasi, layar, dan skema database |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Sistem desain (warna, tipografi, komponen) |
| [`docs/TRACEABILITY_MATRIX.md`](docs/TRACEABILITY_MATRIX.md) | Keterlacakan kebutuhan FR/NFR ke implementasi |
| [`docs/FREE_STACK.md`](docs/FREE_STACK.md) | Layanan gratis yang dipakai dan batasnya |

## Tim dan lisensi

Dikerjakan oleh tim mahasiswa IF350 Software Engineering, Universitas Multimedia Nusantara, sebagai proyek pembelajaran.

Hak cipta © 2026 tim Nota. Kode ini disediakan untuk keperluan akademik; belum dilisensikan untuk penggunaan komersial. Font yang dipakai (Familjen Grotesk, Onest, Spline Sans Mono) berlisensi SIL Open Font License.
