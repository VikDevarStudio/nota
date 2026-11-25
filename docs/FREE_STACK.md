# Stack 100% gratis untuk Nota (tanpa kartu kredit)

Dicek 2026-11-25 dari [free-for-dev](https://github.com/ripienaar/free-for-dev) + dokumen resmi tiap layanan. Batas gratis bisa berubah; cek ulang di dashboard masing-masing.
Aturan: semua layanan di bawah bisa daftar **tanpa kartu kredit**. Yang butuh akun student ditandai **[Student Pack]** (GitHub Student Developer Pack, verifikasi pakai email kampus UMN atau KTM bertanggal).

## 1. Inti app (wajib)

| Kebutuhan | Pakai | Batas gratis | Cukup untuk Nota? | Catatan |
|---|---|---|---|---|
| Hosting Next.js | **Vercel Hobby** | Fungsi maks 300 dtk, cron terbatas, domain `*.vercel.app` gratis | Ya | Khusus non-komersial/personal: cocok untuk tugas kuliah |
| Database + Auth + Realtime + Storage | **Supabase Free** | 2 project, DB 0,5 GB, storage 1 GB, egress 5 GB, 50.000 MAU | Ya (seed + demo jauh di bawah batas) | **Project di-pause kalau 7 hari sepi**: dicegah dengan ping otomatis (lihat §3) |
| Email login (magic link) | **Brevo** (SMTP) | 300 email/hari | Ya | Bawaan Supabase cuma **2 email/jam**, wajib ganti ke custom SMTP. Brevo bisa kirim dari satu alamat email terverifikasi tanpa domain |
| (alternatif email) | Resend | 3.000/bulan, 100/hari | Ya | Perlu domain sendiri supaya bisa kirim ke semua alamat |
| Payment gateway | **Midtrans Sandbox** | Simulator QRIS / VA / e-wallet, tanpa uang asli | Ya | Daftar di midtrans.com/passport (email + no HP). Tidak ada Midtrans di free-for-dev; status "tanpa kartu kredit" belum dikonfirmasi dari halaman resmi, cek saat daftar |
| Repo + CI | **GitHub** (+ Actions) | Repo privat gratis; Actions 2.000 menit/bulan untuk repo privat (lebih banyak dengan [Student Pack]) | Ya | |
| Notifikasi push (FR-11) | **Web Push (VAPID)** bawaan browser | Tanpa vendor, tanpa biaya | Ya | Notifikasi in-app pakai Supabase Realtime; push opsional |

**Diganti karena berbayar:** OTP SMS (Twilio) diganti **email magic link**; Supabase Pro tidak dipakai.

## 2. Library (gratis, open source, jalan di app sendiri)
- QR meja (Sprint 4): npm `qrcode`, dibuat di server, tanpa layanan luar.
- Grafik jam ramai / omzet: `recharts`.
- Kompres foto menu sebelum upload (hemat storage 1 GB): `browser-image-compression`.
- Validasi input: `zod`. Ikon: `@phosphor-icons/react` (sesuai DESIGN.md). Font: Google Fonts via `next/font` (gratis).

## 3. Operasional, monitoring, testing (sesuai rencana QA di deck)

| Kebutuhan | Pakai | Batas gratis | Untuk |
|---|---|---|---|
| Uptime + keep-alive Supabase | **UptimeRobot** | 50 monitor, cek tiap 5 menit | NFR-02 (uptime ≥ 99%). Ping route `/api/health` yang query DB, sekaligus mencegah pause 7 hari |
| (cadangan keep-alive) | GitHub Actions cron | gratis | Workflow terjadwal tiap 2-3 hari ping `/api/health` |
| Error tracking | **Sentry** | 5.000 error/bulan, 1 user | Bug produksi |
| Analitik (opsional) | Vercel Web Analytics (Hobby) / PostHog (1 jt event/bulan) | gratis | Data MOV (opsional) |
| Unit test | Vitest/Jest | open source | Hitung total, state machine, batas retry bayar 3× |
| E2E / UAT otomatis | Playwright | open source | Skenario UAT |
| Performance (NFR-01, NFR-05) | k6 (lokal) + Lighthouse (Chrome) | open source | ≤ 3 dtk, 100 user + 10 restoran |
| Security (NFR-03) | OWASP ZAP + tes RLS | open source | Role, input, session |
| Project management | Jira Free (≤ 10 user), Figma Education | gratis | Sudah dipakai |

## 4. Opsional dari Student Pack
- **Domain gratis 1 tahun** [Student Pack] (mis. Namecheap `.me` / Name.com), perlu kalau mau pakai Resend atau link demo yang lebih rapi. Tanpa ini tetap jalan di `nota-xxx.vercel.app`.
- GitHub Pro + menit Actions tambahan, Copilot Student [Student Pack].

## 4b. Versi Android (.apk), gratis
- **Play Store tidak gratis** (biaya daftar US$25), jadi dilewati.
- **Jalur 1, PWA:** buka link Vercel di Chrome lalu "Tambahkan ke layar utama". Tanpa APK, tanpa biaya, tanpa peringatan.
- **Jalur 2, APK (TWA):** PWA dibungkus jadi APK pakai **Bubblewrap** (CLI Google) atau **PWABuilder**. APK dibagikan lewat **GitHub Releases**. Perlu file `/.well-known/assetlinks.json` di Vercel supaya address bar tidak muncul. Pastikan target SDK 36.
- **Verifikasi developer Android (berlaku di Indonesia sejak 30 Sep 2026):**
  - Akun **limited distribution** gratis, tanpa KTP, maksimal ±20 perangkat (cukup untuk tim + dosen + UAT). Butuh akun Google dengan 2-Step Verification dan profil Google Payments; dokumen tidak menyebut kartu kredit wajib. Belum dicoba.
  - Kalau APK tidak didaftarkan: masih bisa dipasang lewat adb, atau "advanced flow" (sekali setup, tunggu 1 hari).
  - Akun full distribution US$25: tidak dipakai.

## 5. Risiko gratisan & mitigasi
| Risiko | Mitigasi |
|---|---|
| Supabase pause setelah 7 hari sepi | UptimeRobot + GitHub Actions ping `/api/health` |
| Email magic link kena limit/spam | Custom SMTP Brevo; sementara uji pakai email anggota tim |
| Vercel Hobby non-komersial | Aman untuk tugas kuliah; kalau dipakai jualan nanti harus upgrade |
| Midtrans sandbox ≠ uang asli | Memang sesuai scope (pembayaran simulasi) |
| Kuota cron Vercel Hobby terbatas | Pekerjaan terjadwal (kedaluwarsa tagihan, rekap bulanan) pakai `pg_cron` di Supabase atau GitHub Actions |

## Akun yang perlu kamu buat sendiri (tanpa kartu kredit), urut kapan dibutuhkan
| Kapan | Akun | Status (2026-11-25) |
|---|---|---|
| Sudah | GitHub + Student Pack, Vercel (dipakai bareng project lain: aman, env var per project) | Ada |
| Sprint 1 | **Supabase** (project `nota`, region Singapore), **Brevo** (verifikasi 1 email pengirim) | Belum |
| Sprint 3 | **Midtrans** Sandbox | Belum |
| Sprint 6 | **UptimeRobot**, **Sentry**, (opsional) akun limited distribution Android | Belum |

Bukan akun (Claude yang bangun): magic link (Supabase Auth + SMTP Brevo), web push (kunci VAPID dibuat lokal: `npx web-push generate-vapid-keys`, private key kamu simpan di `.env.local`), PWA + APK.
