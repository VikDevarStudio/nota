import Link from "next/link";
import { APP } from "@/lib/auth";

// Entrance (Splash in the prototype): cobalt, receipt logo, tagline, two doors.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-cobalt px-6 pb-10 text-white">
      <div className="mt-auto flex flex-col items-center gap-4">
        <svg width="72" height="72" viewBox="0 0 512 512" aria-hidden>
          <path d="M160 112h192v262l-24-16-24 16-24-16-24 16-24-16-24 16-24-16-24 16z" fill="#fff" />
          <rect x="196" y="168" width="120" height="16" rx="8" fill="#1F3FB8" />
          <rect x="196" y="212" width="84" height="16" rx="8" fill="#1F3FB8" />
          <rect x="196" y="256" width="104" height="16" rx="8" fill="#1F3FB8" />
        </svg>
        <h1 className="font-display text-[2.75rem] leading-none font-bold">Nota</h1>
        <p className="text-body text-cobalt-lt">Pesan dari meja, tanpa antre.</p>
      </div>
      <div className="mt-auto flex w-full flex-col gap-3">
        <Link href="/masuk" className="press flex h-12 items-center justify-center rounded-full bg-white text-body font-semibold text-cobalt">
          Masuk
        </Link>
        <Link href="/jelajah" className="press flex h-12 items-center justify-center rounded-full text-body font-semibold text-white">
          Jelajahi restoran
        </Link>
        <Link href="/unduh" className="press self-center rounded-full bg-white/15 px-4 py-2 text-caption font-semibold">
          Unduh aplikasi Android
        </Link>
        {!APP && (
          <Link href="/owner/daftar" className="press self-center rounded-full bg-white/15 px-4 py-2 text-caption font-semibold">
            untuk restoran
          </Link>
        )}
      </div>
    </main>
  );
}
