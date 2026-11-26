import type { Metadata } from "next";
import { Suspense } from "react";
import { MarkAllReadButton, NotificationList } from "@/components/owner/notification-list";
import { RealtimeRefresh } from "@/components/realtime-refresh";
import { TopBar } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { listMyNotifications } from "@/lib/data/notifications";

export const metadata: Metadata = { title: "Notifikasi" };

async function Content() {
  const [user, items] = await Promise.all([getCurrentUser(), listMyNotifications("owner")]);
  const anyUnread = items.some((n) => !n.read);
  return (
    <>
      {user && <RealtimeRefresh channel="owner-notifications" watch={[{ table: "notifications", filter: `user_id=eq.${user.id}` }]} />}
      <div className="flex justify-end px-4 pb-2">
        <MarkAllReadButton disabled={!anyUnread} />
      </div>
      <div className="px-4 pb-6">
        <NotificationList items={items} />
      </div>
    </>
  );
}

export default function NotifikasiPage() {
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <TopBar title="Notifikasi" backHref="/owner/ringkasan" className="pt-2" />
      <Suspense>
        <Content />
      </Suspense>
    </main>
  );
}
