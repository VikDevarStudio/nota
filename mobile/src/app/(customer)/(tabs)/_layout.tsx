import { NativeTabs } from "expo-router/native-tabs";
import { useLive } from "@/features/customer/data";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { C } from "@/theme";

export default function CustomerTabs() {
  const { session } = useSession();
  const uid = session?.user.id ?? "";
  // Unread customer notifications (owner ones link into /owner).
  const { data: unread } = useLive(
    `unread-${uid}`,
    async () => {
      const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", uid).eq("read", false).not("link", "like", "/owner%");
      return count ?? 0;
    },
    [{ table: "notifications", filter: `user_id=eq.${uid}` }],
  );

  return (
    <NativeTabs tintColor={C.cobalt} backgroundColor={C.white}>
      <NativeTabs.Trigger name="jelajah">
        <NativeTabs.Trigger.Label>Jelajah</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "safari", selected: "safari.fill" }} md="explore" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pesanan">
        <NativeTabs.Trigger.Label>Pesanan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "doc.plaintext", selected: "doc.plaintext.fill" }} md="receipt_long" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="reservasi">
        <NativeTabs.Trigger.Label>Reservasi</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="event" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="notifikasi">
        <NativeTabs.Trigger.Label>Notifikasi</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "bell", selected: "bell.fill" }} md="notifications" />
        <NativeTabs.Trigger.Badge hidden={!unread}>{unread ? String(Math.min(unread, 99)) : undefined}</NativeTabs.Trigger.Badge>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="akun">
        <NativeTabs.Trigger.Label>Akun</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "person", selected: "person.fill" }} md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
