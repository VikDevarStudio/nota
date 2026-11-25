# Struktur App Nota (siap deploy)

Stack rekomendasi: **Next.js 15 (App Router, TypeScript) + Tailwind** sebagai PWA mobile, **Supabase** (Postgres, Auth OTP SMS, Realtime, Storage, RLS), **Midtrans Sandbox** (QRIS, transfer VA, e-wallet), deploy **Vercel**. Desain = INFO/DESIGN.md (token jadi CSS variables / Tailwind theme).

## 1. Struktur folder
```
nota/
├─ app/
│  ├─ (customer)/                 # App pengguna
│  │  ├─ splash, masuk/            # FR login (OTP)
│  │  ├─ jelajah/                  # FR-07 daftar restoran
│  │  ├─ cari/                     # FR-07 pencarian
│  │  ├─ r/[slug]/                 # Detail restoran + menu
│  │  ├─ m/[qrToken]/              # S4: scan QR meja → menu restoran, meja terisi otomatis
│  │  ├─ keranjang/                # FR-08 dine-in (meja) / bawa pulang
│  │  ├─ bayar/[orderId]/          # pilih metode → tagihan → verifikasi → gagal
│  │  ├─ pesanan/ , pesanan/[id]/  # FR-10 status + riwayat
│  │  ├─ reservasi/ , reservasi/baru/  # FR-09 + deposit
│  │  └─ notifikasi/               # FR-11
│  ├─ (owner)/owner/
│  │  ├─ daftar, setup/[step]/     # FR-01, NFR-06 (profil → menu → meja)
│  │  ├─ ringkasan/                # FR-06 dashboard + menu terlaris
│  │  ├─ pesanan/ , pesanan/[id]/  # FR-05 terima/proses/selesai/batal, FR-14 filter bayar
│  │  ├─ menu/ , menu/kategori/ , menu/item/[id]/   # FR-02, FR-04 ketersediaan
│  │  ├─ meja/ , meja/[id]/        # FR-03 (+ S4: cetak / unduh QR meja)
│  │  ├─ antrean/                  # S4: antrean dapur, urut waktu masuk
│  │  ├─ pengaturan/ , pengaturan/pembayaran/       # FR-04 buka/tutup, FR-12 metode
│  │  ├─ pengaturan/tagihan/       # S4: tagihan langganan NOTA + total bulan ini
│  │  └─ notifikasi/               # FR-11 restoran
│  └─ api/
│     ├─ payments/create/route.ts  # FR-13 buat tagihan (Midtrans Snap/Core API)
│     ├─ payments/webhook/route.ts # FR-13 konfirmasi → tandai lunas (verifikasi signature)
│     └─ orders/[id]/status/route.ts
├─ components/ (ui: Button, Stamp, Pill, TicketCard, TearLine, TableBadge, Toggle, Stepper, TabBar, Dialog)
├─ lib/ (supabase client/server, midtrans, format rupiah, auth guard per role)
├─ supabase/migrations/*.sql, seed.sql
├─ public/ (manifest.json, icons, foto dari INFO/assets/photos + kredit)
└─ tests/ (unit: totals, status machine; e2e Playwright: skenario UAT)
```

## 2. Database (Postgres / Supabase), sesuai `supabase/migrations`
| Tabel | Kolom inti |
|---|---|
| profiles | id (= auth.users), role `customer`/`owner`, full_name, phone |
| restaurants | id, owner_id (unik: 1 outlet per owner), name, slug, address, cuisine, photo_url, is_open, opening_hours (jsonb per hari), order_prefix, order_seq, reservation_seq, setup_step 0–3 |
| categories | id, restaurant_id, name, sort |
| menu_items | id, restaurant_id, category_id, name, description, price (int rupiah), photo_url, is_available, sort |
| tables | id, restaurant_id, number, capacity, reservable, active, qr_token (S4) |
| payment_settings | restaurant_id, online_enabled, qris, transfer, ewallet, bank_name/account/holder, ewallet_number |
| orders | id, code (A-0412), restaurant_id, customer_id, type `dine_in`/`bawa_pulang`, table_id, status `baru`/`diproses`/`siap`/`selesai`/`dibatalkan`, note, total (dihitung DB), pickup_at (S4), accepted_at / ready_at / completed_at (S4 waktu tunggu), cancelled_at, cancelled_by, payment_attempts (maks 3) |
| order_items | order_id, menu_item_id, name (snapshot), unit_price, qty, subtotal (generated) |
| payments | id, order_id XOR reservation_id, method, status `belum_bayar`/`lunas`/`gagal`/`kedaluwarsa`, amount, gateway_ref, expires_at, paid_at |
| reservations | id, code (R-0219), restaurant_id, customer_id, date, time, party_size, table_id, status `menunggu`/`dikonfirmasi`/`selesai`/`dibatalkan`, deposit (default 50.000) |
| notifications | id, user_id, title, body, link, read, created_at |
| platform_billing (S4) | view: restaurant, periode, biaya langganan, fee, omzet lunas, total tagihan |

Storage: bucket `menu-photos` (publik baca, owner tulis di folder `<restaurant_id>/`, maks 2 MB).
RPC: `create_order()` (harga & total dihitung di DB). Trigger: kode pesanan/reservasi, state machine status, notifikasi (FR-11). RLS: customer hanya data miliknya; owner hanya restorannya; katalog publik read-only. Grant API eksplisit (project Supabase baru tidak memberi grant default). Realtime: `orders`, `payments`, `notifications`, `reservations`. Uji: `npm run test:db`.

## 3. Alur penting
- **Pesan (FR-08):** keranjang di client → `orders` + `order_items` (harga diambil ulang di server, total dihitung server) → `api/payments/create` → tagihan (QRIS/VA/e-wallet) → webhook Midtrans → `payments.lunas` → order tampil di Owner (realtime).
- **Status (FR-05/10):** owner ubah status (state machine: baru→diproses→siap→selesai; batal hanya dari baru/diproses + refund note) → customer lihat realtime.
- **Reservasi (FR-09):** validasi slot (meja kapasitas ≥ jumlah orang, tidak bentrok jam) → deposit → owner konfirmasi + pilih meja.
- **Dashboard (FR-06):** view SQL agregat per hari: jumlah pesanan, omzet (lunas), menu terlaris.
- **Bayar gagal (FR-13, deck final):** coba lagi / ganti metode maks 3×; gagal ke-3 → order dibatalkan + notifikasi (test case TC-PAY).
- **Deposit reservasi (deck final):** Rp50.000, dipotong dari tagihan saat makan (menekan no-show).
- **S4 QR meja:** owner cetak QR per meja (`/m/[qrToken]`) → customer scan tanpa instal → menu terbuka, Dine-in + nomor meja terisi.
- **S4 Pre-order bawa pulang:** pilih jam ambil di keranjang (slot ≥ waktu sekarang + estimasi siap, dalam jam buka) → `orders.pickup_at`; antrean dapur mengurutkan pre-order berdasarkan jam ambil.
- **S4 Antrean & estimasi:** posisi = jumlah order `baru`/`diproses` yang lebih dulu di restoran itu; estimasi siap = rata-rata (ready_at − accepted_at) 20 order terakhir × posisi; tampil di Status customer ("Antrean ke-3 · siap ±12 menit"), realtime.
- **S4 Dashboard insight:** grafik jam ramai (jumlah order per jam) + rata-rata waktu tunggu (ready_at − created_at) di Ringkasan.
- **S4 Tagihan NOTA:** biaya langganan + persen transaksi dari omzet lunas bulan berjalan, tampil di Pengaturan > Tagihan. Harga disimpan sebagai konstanta (Week 11: Rp499rb + 3%; deck final Week 14: Rp249rb, tanpa persen; pilih salah satu sebelum Sprint 5).

## 4. Sprint (selaras WBS)
1. Setup repo, Supabase, auth OTP, role guard, design tokens + komponen UI.
2. Owner setup (profil, kategori/menu + upload foto, meja), Jelajah/Cari/Detail, keranjang + buat order.
3. Midtrans sandbox + webhook, status pembayaran, order management owner, realtime, notifikasi.
4. Reservasi + deposit, dashboard, pengaturan metode bayar, riwayat.
5. Queue & Insight (Sprint 4 di Jira): QR meja + cetak QR, pre-order jam ambil, antrean dapur + estimasi siap, dashboard jam ramai + waktu tunggu, tagihan NOTA. Layar ini belum ada di Figma: dibangun langsung dari DESIGN.md.
6. Testing (unit + Playwright UAT), performance (≤ 3 s, NFR-01), security (RLS test), deploy Vercel + domain, panduan.

## 5. Yang harus disiapkan user (bukan oleh Claude)
- Akun GitHub, Supabase, Vercel, Midtrans (sandbox) — dibuat sendiri; API key diisi sendiri di `.env.local` / Vercel env (jangan di-commit).
- Provider SMS OTP untuk Supabase Auth (mis. Twilio) atau sementara login email/magic link.
- Verifikasi bisnis di payment gateway hanya jika mau terima uang sungguhan.

## 6. Env (nama variabel saja)
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `MIDTRANS_SERVER_KEY`, `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION=false`.

## 7. Mulai (di sesi baru)
Buka folder baru `nota/`, minta: "Bangun Sprint 1 dari INFO/APP_STRUCTURE.md dan DESIGN.md".
