# Nota

Platform pemesanan restoran online (IF350 Final Project). Satu platform, dua app: **Customer** (jelajah, pesan dine-in / bawa pulang, reservasi, bayar) dan **Owner** (builder restoran, kelola pesanan, ringkasan).

Stack: Next.js 16 (App Router, TypeScript, Tailwind 4) sebagai PWA · Supabase (Postgres, Auth magic link, Realtime, Storage) · Midtrans Sandbox · Vercel. Semua gratis, lihat `docs/FREE_STACK.md`.

## Menjalankan lokal
```bash
npm install
cp .env.example .env.local   # isi sendiri
npm run dev                  # http://localhost:3000
```

## Database
Migrasi ada di `supabase/migrations`, data contoh di `supabase/seed.sql`. Lihat `supabase/README.md`.

## Dokumen
- `docs/APP_STRUCTURE.md`: struktur, database, alur, sprint
- `docs/DESIGN.md`: design system "Bon Nota"
- `docs/TRACEABILITY_MATRIX.md`: FR/NFR ke layar
- `docs/FREE_STACK.md`: layanan gratis yang dipakai

Foto menu: Wikimedia Commons, kredit di `public/photos/CREDITS.md`.
