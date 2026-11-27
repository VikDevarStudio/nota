import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Kebijakan Refund" };

export default function RefundPage() {
  return (
    <LegalPage title="Kebijakan Refund">
      <h2>Pesanan</h2>
      <ul>
        <li>Pesanan yang belum dibayar dan belum diterima restoran bisa kamu batalkan sendiri tanpa biaya.</li>
        <li>Pesanan yang sudah dibayar hanya bisa dibatalkan oleh restoran. Jika restoran membatalkan, dana dikembalikan penuh oleh restoran.</li>
        <li>Pesanan yang sudah diproses tidak bisa dibatalkan oleh pelanggan.</li>
      </ul>
      <h2>Deposit reservasi</h2>
      <ul>
        <li>Deposit Rp 50.000 dipotong dari tagihan pesanan pertamamu di restoran tersebut pada hari reservasi.</li>
        <li>Reservasi yang belum dibayar bisa dibatalkan kapan saja. Setelah deposit dibayar, pembatalan dan pengembalian dana diatur oleh restoran.</li>
        <li>Jika restoran membatalkan reservasimu, deposit dikembalikan penuh.</li>
      </ul>
      <h2>Langganan pemilik restoran</h2>
      <p>
        Pembayaran langganan tidak dapat dikembalikan untuk periode yang sudah berjalan. Jika terjadi tagihan ganda karena kesalahan sistem, hubungi kami untuk
        pengembalian.
      </p>
      <h2>Mode uji</h2>
      <p>Selama proyek ini, pembayaran berjalan di mode sandbox Midtrans sehingga tidak ada dana sungguhan yang perlu dikembalikan.</p>
    </LegalPage>
  );
}
