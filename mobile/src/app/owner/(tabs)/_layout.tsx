import { NativeTabs } from "expo-router/native-tabs";
import { C } from "@/theme";

export default function OwnerTabs() {
  return (
    <NativeTabs tintColor={C.cobalt} backgroundColor={C.white} indicatorColor={C.cobaltLt} labelStyle={{ color: C.ink2 }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Ringkasan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "chart.bar", selected: "chart.bar.fill" }} md="dashboard" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pesanan">
        <NativeTabs.Trigger.Label>Pesanan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "list.bullet.rectangle", selected: "list.bullet.rectangle.fill" }} md="receipt_long" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="menu">
        <NativeTabs.Trigger.Label>Menu</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "fork.knife", selected: "fork.knife" }} md="restaurant_menu" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="meja">
        <NativeTabs.Trigger.Label>Meja</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "square.grid.2x2", selected: "square.grid.2x2.fill" }} md="table_restaurant" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pengaturan">
        <NativeTabs.Trigger.Label>Pengaturan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "gearshape", selected: "gearshape.fill" }} md="settings" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
