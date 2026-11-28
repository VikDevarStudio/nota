import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ProfileForm } from "@/components/auth/profile-form";
import { Brand } from "@/components/brand";
import { APP, getCurrentUser, safeNext } from "@/lib/auth";

export const metadata: Metadata = { title: "Lengkapi profil" };

async function Content({ searchParams }: Pick<PageProps<"/lengkapi-profil">, "searchParams">) {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");
  const { next } = await searchParams;
  const to = safeNext(typeof next === "string" ? next : null) ?? (APP === "owner" || user.role === "owner" ? "/owner/ringkasan" : "/jelajah");
  return <ProfileForm initial={user} next={to} submitLabel="Lanjut" consent={!user.termsAccepted} />;
}

export default function LengkapiProfilPage({ searchParams }: PageProps<"/lengkapi-profil">) {
  return (
    <main className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 pt-10 pb-8">
      <Brand />
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-title font-bold">Satu langkah lagi</h1>
        <p className="text-body text-ink-2">Isi nama dan username. Ini yang dilihat restoran saat kamu pesan.</p>
      </div>
      <Suspense>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
