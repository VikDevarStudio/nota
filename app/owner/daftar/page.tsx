import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MagicLinkForm } from "@/app/masuk/magic-link-form";

export const metadata: Metadata = { title: "Daftar restoran" };

// FR-01: owner registration. Restaurant profile, menu and tables follow in the 3-step setup (NFR-06).
export default function OwnerDaftarPage() {
  return (
    <main className="flex flex-1 flex-col gap-8 px-4 pt-16 pb-8">
      <span className="self-start rounded-full bg-cobalt-lt px-3 py-1 text-caption font-semibold text-cobalt">untuk restoran</span>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-hero font-bold">Buka restoranmu di Nota</h1>
        <p className="text-lead text-ink-2">Profil, menu, dan meja siap dalam kurang dari 30 menit. Tanpa coding.</p>
      </div>
      <Suspense>
        <MagicLinkForm role="owner" />
      </Suspense>
      <p className="mt-auto text-center text-small text-ink-3">
        Sudah punya akun?{" "}
        <Link href="/masuk?next=/owner/ringkasan" className="font-semibold text-cobalt">
          Masuk
        </Link>
      </p>
    </main>
  );
}
