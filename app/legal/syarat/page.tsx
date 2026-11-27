import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Syarat Layanan" };

export default function SyaratPage() {
  return (
    <LegalPage title="Syarat Layanan">
      <h2>Tentang layanan</h2>
      <p>
        Nota menghubungkan pelanggan dengan restoran untuk memesan dari meja, memesan untuk dibawa pulang, dan reservasi. Restoran bertanggung jawab atas makanan,
        harga, dan pelayanannya.
      </p>
      <h2>Akun</h2>
      <ul>
        <li>Kamu bertanggung jawab menjaga kerahasiaan kata sandi dan kode verifikasi.</li>
        <li>Satu akun bisa dipakai di aplikasi pelanggan (Nota) dan aplikasi restoran (Nota Resto).</li>
        <li>Dilarang memakai Nota untuk pesanan palsu, mengganggu restoran, atau mencoba membobol sistem.</li>
      </ul>
      <h2>Harga dan pembayaran</h2>
      <ul>
        <li>Harga ditampilkan dalam Rupiah dan dihitung ulang oleh sistem saat pesanan dibuat. Tidak ada biaya tersembunyi.</li>
        <li>Deposit reservasi Rp 50.000 dipotong dari tagihan di restoran pada hari yang sama.</li>
        <li>Reservasi yang depositnya belum dibayar dalam 15 menit dibatalkan otomatis.</li>
        <li>Selama proyek ini, semua pembayaran berjalan di mode uji Midtrans dan tidak menarik uang sungguhan.</li>
      </ul>
      <h2>Biaya</h2>
      <ul>
        <li>Gratis untuk pelanggan: tidak ada biaya layanan; harga yang dibayar sama dengan harga menu.</li>
        <li>
          Pemilik restoran: langganan Rp 249.000 per outlet per 30 hari, dengan masa coba gratis 7 hari. Tidak diperpanjang otomatis; pemilik membayar sendiri
          tiap periode. Jika masa aktif habis, restoran berhenti menerima pesanan dan reservasi baru sampai diperpanjang.
        </li>
      </ul>
      <h2>Pembatalan</h2>
      <p>
        Lihat <Link href="/legal/refund">Kebijakan Refund</Link>.
      </p>
      <h2>Batasan tanggung jawab</h2>
      <ul>
        <li>Layanan disediakan apa adanya sebagai proyek pembelajaran, tanpa jaminan ketersediaan atau bebas gangguan.</li>
        <li>
          Sejauh diizinkan hukum, tanggung jawab pengelola Nota atas kerugian apa pun terbatas pada jumlah yang kamu bayarkan melalui Nota untuk transaksi
          terkait. Selama mode uji, jumlah itu Rp 0.
        </li>
        <li>Kualitas makanan, ketersediaan menu, dan pelayanan adalah tanggung jawab restoran masing-masing.</li>
      </ul>
      <p>Kami dapat mengubah syarat ini; perubahan berlaku sejak tanggal pembaruan di atas.</p>
    </LegalPage>
  );
}
