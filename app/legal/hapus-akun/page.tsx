import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteAccount } from "@/components/auth/delete-account";
import { LegalPage } from "@/components/legal";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Hapus akun" };

async function Action() {
  const user = await getCurrentUser();
  if (!user)
    return (
      <p>
        <Link href="/masuk?next=/legal/hapus-akun">Masuk</Link> dulu dengan akun yang ingin dihapus, lalu kembali ke halaman ini.
      </p>
    );
  return (
    <>
      <p>
        Masuk sebagai <span className="font-semibold text-ink">{user.email}</span>.
      </p>
      <DeleteAccount />
    </>
  );
}

export default function HapusAkunPage() {
  return (
    <LegalPage title="Hapus akun">
      <p>Menghapus akun bersifat permanen dan tidak bisa dibatalkan.</p>
      <ul>
        <li>Dihapus: email, nama, username, nomor HP, kata sandi, dan notifikasi.</li>
        <li>Tetap ada tanpa identitasmu: riwayat pesanan dan reservasi di restoran (untuk catatan transaksi restoran).</li>
        <li>Pesanan atau reservasi yang masih berjalan harus selesai atau dibatalkan dulu.</li>
        <li>Akun pemilik restoran: hubungi kami untuk menutup restoran terlebih dahulu.</li>
      </ul>
      <Suspense>
        <Action />
      </Suspense>
    </LegalPage>
  );
}
