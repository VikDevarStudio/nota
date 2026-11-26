import type { Metadata } from "next";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { NewPasswordForm } from "./form";

export const metadata: Metadata = { title: "Kata sandi baru" };

export default function SandiBaruPage() {
  return (
    <main className="flex flex-1 flex-col gap-6 px-4 pt-10 pb-8">
      <Brand />
      <h1 className="font-display text-title font-bold">Buat kata sandi baru</h1>
      <Suspense>
        <NewPasswordForm />
      </Suspense>
    </main>
  );
}
