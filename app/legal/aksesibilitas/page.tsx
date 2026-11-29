import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Pernyataan Aksesibilitas" };

export default function AksesibilitasPage() {
  return (
    <LegalPage title="Pernyataan Aksesibilitas">
      <p className="font-semibold text-ink">Draf: pernyataan ini belum ditinjau oleh pihak yang berkompeten.</p>
      <p>Nota menargetkan standar WCAG 2.2 level AA untuk web dan aplikasi Android.</p>
      <h2>Yang sudah kami lakukan</h2>
      <ul>
        <li>Setiap kolom isian punya label, dan tombol ikon punya nama untuk pembaca layar.</li>
        <li>Web bisa dipakai penuh dengan keyboard, dengan penanda fokus yang terlihat.</li>
        <li>Warna teks dan tombol memenuhi rasio kontras AA. Status tidak hanya ditandai dengan warna.</li>
        <li>Kolom wajib ditandai dengan bintang (*).</li>
      </ul>
      <h2>Yang belum sempurna</h2>
      <ul>
        <li>Pengujian manual dengan pembaca layar (TalkBack, NVDA) belum lengkap.</li>
        <li>Halaman pembayaran Midtrans dan login Google dikelola pihak lain.</li>
      </ul>
      <h2>Laporkan kendala</h2>
      <p>Kalau ada bagian yang sulit dipakai, hubungi kami lewat kontak di bawah. Sebutkan halaman dan perangkat yang kamu pakai.</p>
    </LegalPage>
  );
}
