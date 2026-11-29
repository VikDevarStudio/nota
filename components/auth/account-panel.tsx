import { SignOut } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { ProfileForm } from "@/components/auth/profile-form";
import { Panel } from "@/components/ui";
import type { CurrentUser } from "@/lib/auth";

/** Profile + legal links + sign out; shared by the customer Akun tab and owner Pengaturan. */
export function AccountPanel({ user }: { user: CurrentUser }) {
  return (
    <div className="flex flex-col gap-4">
      <Panel className="flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <span className="font-display text-sub font-semibold">Profil</span>
          <span className="text-small text-ink-2">{user.email}</span>
        </div>
        <ProfileForm initial={user} />
      </Panel>
      <Panel className="flex flex-col divide-y divide-line p-0">
        {[
          ["/legal/privasi", "Kebijakan Privasi"],
          ["/legal/syarat", "Syarat Layanan"],
          ["/legal/refund", "Kebijakan Refund"],
          ["/legal/cookie", "Kebijakan Cookie"],
          ["/legal/aksesibilitas", "Aksesibilitas"],
          ["/api/akun/ekspor", "Unduh data saya"],
          ["/legal/hapus-akun", "Hapus akun"],
        ].map(([href, label]) =>
          // The export is a file download (API route), not a page: plain <a>, no client navigation/prefetch.
          href.startsWith("/api/") ? (
            <a key={href} href={href} download className="press flex min-h-12 items-center px-4 text-body">
              {label}
            </a>
          ) : (
            <Link key={href} href={href} className="press flex min-h-12 items-center px-4 text-body">
              {label}
            </Link>
          ),
        )}
      </Panel>
      <form action="/auth/keluar" method="post">
        <button type="submit" className="press flex h-12 w-full items-center justify-center gap-2 rounded-full bg-err-tint text-body font-semibold text-err-tx">
          <SignOut size={20} aria-hidden /> Keluar
        </button>
      </form>
    </div>
  );
}
