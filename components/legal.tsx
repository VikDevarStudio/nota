import type { ReactNode } from "react";
import { Screen } from "@/components/customer/screen";
import { TopBar } from "@/components/ui";

export const LEGAL_UPDATED = "26 November 2026";
/** Contact for privacy/legal requests; set NEXT_PUBLIC_CONTACT_EMAIL in each deployment. */
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Screen>
      <TopBar title={title} backHref="/" />
      <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-10 text-body text-ink-2 [&_a]:text-cobalt [&_a]:underline [&_h2]:pt-2 [&_h2]:font-display [&_h2]:text-sub [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc">
        <p className="text-small text-ink-3">Terakhir diperbarui {LEGAL_UPDATED}</p>
        <p className="rounded-panel bg-hl-tint p-3 text-small text-warn-tx">
          Nota adalah proyek tugas mata kuliah IF350 Universitas Multimedia Nusantara, bukan layanan komersial. Pembayaran berjalan di mode uji (sandbox)
          Midtrans: tidak ada uang sungguhan yang ditarik.
        </p>
        {children}
        <h2>Kontak</h2>
        <p>{CONTACT ? <a href={`mailto:${CONTACT}`}>{CONTACT}</a> : "Hubungi pengelola proyek melalui dosen pengampu IF350 UMN."}</p>
      </main>
    </Screen>
  );
}
