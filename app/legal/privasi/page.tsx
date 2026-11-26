import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Kebijakan Privasi" };

// Mengacu pada UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).
export default function PrivasiPage() {
  return (
    <LegalPage title="Kebijakan Privasi">
      <p>Halaman ini menjelaskan data apa yang kami kumpulkan, untuk apa, dengan siapa dibagikan, dan hak kamu atas data tersebut.</p>
      <h2>Data yang kami kumpulkan</h2>
      <ul>
        <li>Akun: email, nama, username, nomor HP (opsional), dan kata sandi yang disimpan dalam bentuk hash oleh Supabase Auth.</li>
        <li>Jika masuk dengan Google: nama dan email dari akun Google kamu.</li>
        <li>Transaksi: pesanan, reservasi, catatan pesanan, dan status pembayaran. Kami tidak menyimpan nomor kartu atau rekening pelanggan.</li>
        <li>Pemilik restoran: profil restoran, menu, foto menu, meja, dan pengaturan pembayaran (nomor rekening hanya terlihat oleh pemilik).</li>
        <li>
          Teknis: cookie sesi login dan isi keranjang di perangkatmu (lihat <Link href="/legal/cookie">Kebijakan Cookie</Link>).
        </li>
      </ul>
      <p>Kami tidak memakai iklan, pelacak analitik, atau AI untuk memproses data kamu.</p>
      <h2>Untuk apa data dipakai</h2>
      <ul>
        <li>Membuat dan mengamankan akun, serta mengirim kode verifikasi lewat email.</li>
        <li>Meneruskan pesanan dan reservasi ke restoran. Restoran melihat nama, username, dan nomor HP (jika diisi), tidak melihat email.</li>
        <li>Memproses pembayaran dan mengirim notifikasi status pesanan.</li>
      </ul>
      <h2>Pihak ketiga yang menerima data</h2>
      <ul>
        <li>Supabase (database dan login), server di Singapura.</li>
        <li>Vercel (hosting aplikasi).</li>
        <li>Midtrans (pembayaran, mode sandbox): nama, email, nomor tagihan, dan nominal.</li>
        <li>Brevo (pengiriman email kode verifikasi): alamat email.</li>
        <li>Google (hanya jika kamu memilih masuk dengan Google).</li>
      </ul>
      <h2>Penyimpanan</h2>
      <p>Data akun disimpan selama akun aktif. Saat akun dihapus, profil kamu dihapus permanen; riwayat pesanan di restoran tetap ada tanpa identitas kamu.</p>
      <h2>Hak kamu</h2>
      <ul>
        <li>Melihat dan memperbarui data di halaman Akun.</li>
        <li>
          Menghapus akun kapan saja: <Link href="/legal/hapus-akun">Hapus akun</Link>.
        </li>
        <li>Meminta salinan data atau mengajukan keberatan melalui kontak di bawah.</li>
      </ul>
      <h2>Usia</h2>
      <p>Nota ditujukan untuk pengguna berusia 18 tahun ke atas. Pengguna di bawah 18 tahun harus memakai Nota dengan izin orang tua atau wali.</p>
    </LegalPage>
  );
}
