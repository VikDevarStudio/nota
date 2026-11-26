import { Button } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="num text-hero font-semibold text-ink-3">404</p>
      <h1 className="font-display text-section font-bold">Halaman tidak ditemukan</h1>
      <p className="text-body text-ink-2">Tautannya mungkin salah atau sudah tidak berlaku.</p>
      <Button href="/jelajah">Kembali ke Jelajah</Button>
    </main>
  );
}
