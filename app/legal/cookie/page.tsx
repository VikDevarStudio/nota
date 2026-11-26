import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Kebijakan Cookie" };

export default function CookiePage() {
  return (
    <LegalPage title="Kebijakan Cookie">
      <p>Nota hanya memakai penyimpanan yang wajib agar aplikasi berfungsi. Karena itu kami tidak menampilkan banner persetujuan cookie.</p>
      <ul>
        <li>Cookie sesi Supabase (sb-…): menjaga kamu tetap masuk. Dihapus saat kamu keluar.</li>
        <li>Penyimpanan lokal keranjang: menyimpan isi keranjang di perangkatmu, tidak dikirim ke server sampai kamu memesan.</li>
      </ul>
      <p>Tidak ada cookie iklan, analitik, atau pelacak pihak ketiga. Halaman pembayaran Midtrans dan login Google memiliki kebijakan cookie masing-masing.</p>
    </LegalPage>
  );
}
