import type { Metadata } from "next";
import { Suspense } from "react";
import { Loading } from "@/components/customer/loading";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { getCurrentUser } from "@/lib/auth";
import { listMyNotifications } from "@/lib/data/notifications";
import { NotifList } from "./list";

export const metadata: Metadata = { title: "Notifikasi" };

async function Notifications() {
  const user = await getCurrentUser();
  const items = await listMyNotifications("customer");
  return (
    <>
      {user && <RealtimeRefresh channel={`notif-${user.id}`} watch={[{ table: "notifications", filter: `user_id=eq.${user.id}` }]} />}
      <NotifList
        items={items.map((n) => ({ id: n.id, title: n.title, body: n.body, link: n.link, read: n.read, createdAt: n.created_at }))}
      />
    </>
  );
}

export default function NotifikasiPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pt-6 pb-6">
      <Suspense fallback={<Loading />}>
        <Notifications />
      </Suspense>
    </main>
  );
}
