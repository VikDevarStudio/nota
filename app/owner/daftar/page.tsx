import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { Brand } from "@/components/brand";

export const metadata: Metadata = { title: "Daftar restoran" };

// FR-01: owner registration. Restaurant profile, menu and tables follow in the 3-step setup (NFR-06).
export default function OwnerDaftarPage() {
  return (
    <main className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 pt-10 pb-8">
      <Brand owner />
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-title font-bold">Buka restoranmu di Nota</h1>
        <p className="text-body text-ink-2">Profil, menu, dan meja siap dalam kurang dari 30 menit. Tanpa coding.</p>
      </div>
      <Suspense>
        <AuthForm initialMode="daftar" defaultNext="/owner/ringkasan" />
      </Suspense>
    </main>
  );
}
