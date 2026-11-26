import { DownloadSimple } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { Screen } from "@/components/customer/screen";
import { Panel, TopBar } from "@/components/ui";

export const metadata: Metadata = {
  title: "Unduh aplikasi",
  description: "Unduh aplikasi Android Nota (pelanggan) dan Nota Resto (pemilik restoran).",
};

// Where the APKs are hosted is configured per deployment, not in the repo.
/** A Google Drive share link ("…/file/d/<id>/view") becomes a direct download instead of Drive's preview page. */
const direct = (u?: string) => {
  const id = u?.match(/drive\.google\.com\/file\/d\/([\w-]+)/)?.[1];
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : u;
};
const APPS = [
  { name: "Nota", who: "Untuk pelanggan: pesan, reservasi, dan bayar.", url: direct(process.env.NEXT_PUBLIC_APK_CUSTOMER_URL), owner: false },
  { name: "Nota Resto", who: "Untuk pemilik restoran: kelola pesanan, menu, dan meja.", url: direct(process.env.NEXT_PUBLIC_APK_OWNER_URL), owner: true },
];

export default function UnduhPage() {
  return (
    <Screen>
      <TopBar title="Unduh aplikasi" backHref="/" />
      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-10">
        <p className="text-body text-ink-2">Aplikasi Android. Satu akun bisa dipakai di kedua aplikasi.</p>
        {APPS.map((a) => (
          <Panel key={a.name} className="flex flex-col gap-3">
            <Brand owner={a.owner} />
            <p className="text-small text-ink-2">{a.who}</p>
            {a.url ? (
              <a href={a.url} className="press flex h-12 items-center justify-center gap-2 rounded-full bg-cobalt text-body font-semibold text-white">
                <DownloadSimple size={20} aria-hidden /> Unduh {a.name} (.apk)
              </a>
            ) : (
              <p className="text-small text-ink-3">Segera tersedia.</p>
            )}
          </Panel>
        ))}
        <Panel className="flex flex-col gap-2">
          <h2 className="font-display text-sub font-semibold">Cara memasang</h2>
          <ol className="ml-5 flex list-decimal flex-col gap-1.5 text-small text-ink-2">
            <li>Buka file .apk yang sudah terunduh, lalu ketuk Install.</li>
            <li>Kalau diminta, izinkan browser memasang aplikasi dari sumber ini.</li>
            <li>
              Kalau muncul peringatan Google Play Protect, ketuk <b className="text-ink">More details</b> lalu <b className="text-ink">Install anyway</b>. Peringatan ini muncul
              untuk semua aplikasi yang belum ada di Play Store.
            </li>
          </ol>
        </Panel>
        <p className="text-caption text-ink-3">Proyek tugas IF350 UMN. Pembayaran berjalan di mode uji, tidak ada uang sungguhan yang ditarik.</p>
      </main>
    </Screen>
  );
}
