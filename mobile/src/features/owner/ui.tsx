import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, RefreshControl, ScrollView, Switch, Text, View, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Keyboard, Pill, Stamp } from "@/components/nota/ui";
import { formatJam } from "@/lib/format";
import { C, F, R, S, T } from "@/theme";
import { isPaid, METHOD_LABEL, paidPayment, type OrderStatus, type Payment } from "./data";

/** Owner screen scaffold: paper background, pull-to-refresh, optional title + right slot. `header` = pushed screen with native header. */
export function OwnerPage({
  title,
  right,
  children,
  onRefresh,
  refreshing = false,
  header,
  footer,
}: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
  header?: boolean;
  footer?: ReactNode;
}) {
  return (
    <SafeAreaView edges={header ? ["bottom"] : ["top"]} style={{ flex: 1, backgroundColor: C.paper }}>
      <Keyboard>
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.cobalt} colors={[C.cobalt]} /> : undefined}
        >
          {(title || right) && (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
              {title ? (
                <Text accessibilityRole="header" style={[T.title, { flex: 1 }]}>
                  {title}
                </Text>
              ) : (
                <View />
              )}
              {right}
            </View>
          )}
          {children}
        </ScrollView>
        {footer && <View style={{ backgroundColor: C.white, padding: 16, gap: 8, borderTopWidth: 1, borderTopColor: C.line }}>{footer}</View>}
      </Keyboard>
    </SafeAreaView>
  );
}

export function Icon({ ios, md, size = 22, color = C.ink2 }: { ios: SymbolViewProps["name"] & string; md: string; size?: number; color?: string }) {
  return <SymbolView name={{ ios, android: md } as SymbolViewProps["name"]} size={size} tintColor={color} />;
}

/** White list panel; children rows are separated by hairlines. */
export function List({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ backgroundColor: C.white, borderRadius: R.panel, overflow: "hidden", ...S.l1 }, style]}>{children}</View>;
}
export const Sep = () => <View style={{ height: 1, backgroundColor: C.line }} />;

export function NavRow({ title, subtitle, onPress, right }: { title: string; subtitle?: string; onPress: () => void; right?: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      style={({ pressed }) => ({ minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, backgroundColor: C.white, opacity: pressed ? 0.8 : 1 })}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[T.body, { fontFamily: F.sansSemi }]}>{title}</Text>
        {subtitle && (
          <Text style={T.small} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
      <Icon ios="chevron.right" md="chevron_right" size={18} />
    </Pressable>
  );
}

export function SwitchRow({ label, helper, value, onChange, disabled }: { label: string; helper?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={{ minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.white, opacity: disabled ? 0.5 : 1 }}>
      <View style={{ flex: 1 }}>
        <Text style={[T.body, { fontFamily: F.sansSemi }]}>{label}</Text>
        {helper && <Text style={T.small}>{helper}</Text>}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: C.cobalt, false: C.lineUi }}
        thumbColor={C.white}
      />
    </View>
  );
}

export function Chip({ label, selected, onPress, a11y }: { label: string; selected: boolean; onPress: () => void; a11y?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        minHeight: 40,
        paddingHorizontal: 14,
        borderRadius: R.pill,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: selected ? C.ink : C.white,
        borderWidth: 1,
        borderColor: selected ? C.ink : C.line,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Text style={{ fontFamily: F.sansSemi, fontSize: 14, color: selected ? C.white : C.ink }}>{label}</Text>
    </Pressable>
  );
}

export function ChipRow({ children, label }: { children: ReactNode; label: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={label} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      {children}
    </ScrollView>
  );
}

export function TableBadge({ number }: { number: number }) {
  return (
    <View accessibilityLabel={`Meja ${number}`} style={{ minWidth: 48, height: 48, borderRadius: R.badge, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}>
      <Text style={{ fontFamily: F.sansMedium, fontSize: 10, color: C.white, letterSpacing: 0.6 }}>MEJA</Text>
      <Text style={{ fontFamily: F.mono, fontSize: 17, color: C.white }}>{number}</Text>
    </View>
  );
}

export function TakeawayBadge() {
  return (
    <View style={{ minWidth: 48, height: 48, borderRadius: R.badge, backgroundColor: C.sheet, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}>
      <Text style={{ fontFamily: F.sansSemi, fontSize: 11, color: C.ink, textAlign: "center" }}>{"BAWA\nPULANG"}</Text>
    </View>
  );
}

/** Progress states are pills, terminal states are stamps (DESIGN.md §4). */
export function OrderStatusMark({ status }: { status: OrderStatus }) {
  switch (status) {
    case "baru":
      return <Pill tone="hl">Baru</Pill>;
    case "diproses":
      return <Pill tone="cobalt">Diproses</Pill>;
    case "siap":
      return <Pill tone="ok">Siap</Pill>;
    case "selesai":
      return <Stamp tone="ok">Selesai</Stamp>;
    case "dibatalkan":
      return <Stamp tone="error">Dibatalkan</Stamp>;
  }
}

/** LUNAS (+ method) or BELUM BAYAR stamp (FR-14). */
export function PayMark({ payments, withTime }: { payments: Payment[]; withTime?: boolean }) {
  if (!isPaid({ payments })) return <Stamp tone="error">Belum bayar</Stamp>;
  const p = paidPayment({ payments });
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Stamp tone="ok">Lunas</Stamp>
      {p && <Text style={T.small}>{METHOD_LABEL[p.method] + (withTime && p.paid_at ? ` · ${formatJam(p.paid_at)}` : "")}</Text>}
    </View>
  );
}

export const SETUP_STEPS = ["Profil", "Menu", "Meja"] as const;

export function SetupHeader({ step, title }: { step: 1 | 2 | 3; title: string }) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={[T.small, { fontFamily: F.sansMedium }]}>
        Langkah {step} dari 3 · {SETUP_STEPS[step - 1]}
      </Text>
      <View style={{ flexDirection: "row", gap: 4 }} importantForAccessibility="no-hide-descendants">
        {SETUP_STEPS.map((s, i) => (
          <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < step ? C.cobalt : C.line }} />
        ))}
      </View>
      <Text accessibilityRole="header" style={T.title}>
        {title}
      </Text>
    </View>
  );
}

export function Stepper({ label, value, onChange, min, max }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number }) {
  const btn = (txt: string, a11y: string, next: number, off: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      disabled={off}
      onPress={() => onChange(next)}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: R.pill, backgroundColor: off ? C.sheet : C.cobaltLt, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.8 : 1 })}
    >
      <Text style={{ fontFamily: F.sansSemi, fontSize: 20, color: off ? C.lineUi : C.cobalt }}>{txt}</Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }} accessibilityLabel={`${label}: ${value}`}>
      {btn("−", `Kurangi ${label.toLowerCase()}`, value - 1, value <= min)}
      <Text style={[T.num, { minWidth: 28, textAlign: "center", fontSize: 17 }]}>{value}</Text>
      {btn("+", `Tambah ${label.toLowerCase()}`, value + 1, value >= max)}
    </View>
  );
}

export function Ok({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <Text accessibilityLiveRegion="polite" style={[T.small, { color: C.ok, fontFamily: F.sansMedium }]}>
      {children}
    </Text>
  );
}

export function SectionTitle({ children, count }: { children: string; count?: number }) {
  return (
    <Text accessibilityRole="header" style={T.sub}>
      {children}
      {count !== undefined && <Text style={[T.small, { fontFamily: F.sansMedium }]}> {count}</Text>}
    </Text>
  );
}
