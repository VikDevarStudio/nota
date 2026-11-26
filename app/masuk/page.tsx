import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { Brand } from "@/components/brand";
import { APP } from "@/lib/auth";

export const metadata: Metadata = { title: "Masuk" };

export default function MasukPage() {
  const owner = APP === "owner";
  return (
    <main className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 pt-10 pb-8">
      <Brand />
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-title font-bold">{owner ? "Kelola restoranmu" : "Selamat datang"}</h1>
        <p className="text-body text-ink-2">
          {owner ? "Satu akun bisa dipakai di Nota (pelanggan) dan Nota Resto." : "Pesan dari meja, reservasi, dan bayar tanpa antre."}
        </p>
      </div>
      <Suspense>
        <AuthForm />
      </Suspense>
      {!owner && (
        <Link href="/jelajah" className="press self-center py-2 text-body font-semibold text-ink-2">
          Jelajahi tanpa masuk
        </Link>
      )}
      <p className="mt-auto text-center text-caption text-ink-3">
        Dengan melanjutkan, kamu setuju dengan{" "}
        <Link href="/legal/syarat" className="underline">
          Syarat Layanan
        </Link>{" "}
        dan{" "}
        <Link href="/legal/privasi" className="underline">
          Kebijakan Privasi
        </Link>
        .
      </p>
    </main>
  );
}
