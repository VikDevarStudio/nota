import * as WebBrowser from "expo-web-browser";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, Text, View, type ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Card, Keyboard, Pill, Stamp } from "@/components/nota/ui";
import { formatRupiah } from "@/lib/format";
import { C, F, R, S, T } from "@/theme";
import { METHOD_LABEL, SIMULATOR_URL, type OrderStatus, type PayMethod, type ReservationStatus } from "./data";

/** Scrolling screen with pull-to-refresh and an optional footer pinned to the bottom (outside the scroll). */
export function Screen({
  children,
  edges = ["bottom"],
  onRefresh,
  footer,
}: {
  children: ReactNode;
  edges?: ("top" | "bottom")[];
  onRefresh?: () => Promise<unknown>;
  footer?: ReactNode;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const refresh = onRefresh
    ? async () => {
        setRefreshing(true);
        await onRefresh();
        setRefreshing(false);
      }
    : undefined;
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: C.paper }}>
      <Keyboard>
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.cobalt} colors={[C.cobalt]} /> : undefined}
        >
          {children}
        </ScrollView>
        {footer}
      </Keyboard>
    </SafeAreaView>
  );
}

/** White bottom bar for the main action of a screen. */
export function Footer({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: C.white, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, gap: 8, ...S.l2 }}>{children}</View>;
}

export function TearLine() {
  return <View style={{ borderTopWidth: 1.5, borderStyle: "dashed", borderColor: C.tear, marginHorizontal: 16 }} />;
}

/** Card split by tear lines into padded sections. */
export function Ticket({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <Card style={{ padding: 0, ...style }}>{children}</Card>;
}
export function Section({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ padding: 16, gap: 8 }, style]}>{children}</View>;
}

export function Row({ left, right }: { left: ReactNode; right: ReactNode }) {
  return <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>{left}{right}</View>;
}

export function TotalRow({ label = "Total", amount }: { label?: string; amount: number }) {
  return <Row left={<Text style={[T.body, { fontFamily: F.sansSemi }]}>{label}</Text>} right={<Text style={[T.num, { fontSize: 20 }]}>{formatRupiah(amount)}</Text>} />;
}

/** Reservation deposit deducted from this order (same as web DepositLine). */
export function DepositLine({ discount }: { discount: number }) {
  if (discount <= 0) return null;
  return (
    <Row
      left={<Text style={[T.small, { color: C.ok }]}>Potongan deposit reservasi</Text>}
      right={<Text style={[T.num, { fontSize: 13, color: C.ok }]}>-{formatRupiah(discount)}</Text>}
    />
  );
}

export function Stepper({ value, onChange, label, min = 0, max = 99 }: { value: number; onChange: (v: number) => void; label: string; min?: number; max?: number }) {
  const btn = (delta: number, sign: string, name: string) => {
    const off = delta < 0 ? value <= min : value >= max;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} ${label.toLowerCase()}`}
        accessibilityState={{ disabled: off }}
        disabled={off}
        hitSlop={4}
        onPress={() => onChange(value + delta)}
        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: R.pill, alignItems: "center", justifyContent: "center", backgroundColor: off ? C.sheet : C.ink, opacity: pressed ? 0.8 : 1 })}
      >
        <Text style={{ fontFamily: F.sansSemi, fontSize: 22, lineHeight: 26, color: off ? C.lineUi : C.white }}>{sign}</Text>
      </Pressable>
    );
  };
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }} accessibilityLabel={`${label}: ${value}`}>
      {btn(-1, "−", "Kurangi")}
      <Text style={[T.num, { minWidth: 28, textAlign: "center", fontSize: 17 }]}>{value}</Text>
      {btn(1, "+", "Tambah")}
    </View>
  );
}

export function StatusMark({ status }: { status: OrderStatus }) {
  switch (status) {
    case "baru":
      return <Pill tone="cobalt">Baru</Pill>;
    case "diproses":
      return <Pill tone="hl">Diproses</Pill>;
    case "siap":
      return <Pill tone="ok">Siap</Pill>;
    case "selesai":
      return <Stamp tone="ok">Selesai</Stamp>;
    case "dibatalkan":
      return <Stamp tone="error">Dibatalkan</Stamp>;
  }
}

export function ReservationMark({ status }: { status: ReservationStatus }) {
  switch (status) {
    case "menunggu":
      return <Pill>Menunggu</Pill>;
    case "dikonfirmasi":
      return <Stamp tone="ok">Dikonfirmasi</Stamp>;
    case "selesai":
      return <Stamp tone="ok">Selesai</Stamp>;
    case "dibatalkan":
      return <Stamp tone="error">Dibatalkan</Stamp>;
  }
}

export function PaidStamp({ paid }: { paid: boolean }) {
  return paid ? <Stamp tone="ok">Lunas</Stamp> : <Stamp tone="error">Belum bayar</Stamp>;
}

export function Chip({ label, selected, onPress, style }: { label: string; selected: boolean; onPress: () => void; style?: ViewStyle }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[{ minHeight: 44, paddingHorizontal: 16, borderRadius: R.pill, justifyContent: "center", backgroundColor: selected ? C.ink : C.white, ...(selected ? {} : S.l1) }, style]}
    >
      <Text style={{ fontFamily: F.sansSemi, fontSize: 14, color: selected ? C.white : C.ink2 }}>{label}</Text>
    </Pressable>
  );
}

/** Two-option toggle (Dine-in / Bawa pulang). */
export function Segmented<V extends string>({ value, options, onChange, label }: { value: V; options: { value: V; label: string }[]; onChange: (v: V) => void; label: string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", backgroundColor: C.sheet, borderRadius: R.pill, padding: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(o.value)}
            style={{ flex: 1, minHeight: 44, borderRadius: R.pill, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.ink : "transparent" }}
          >
            <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color: on ? C.white : C.ink2 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export type PickerOption = { value: string; label: string; hint?: string; disabled?: boolean };

/** Field that opens a bottom sheet with grouped options (like the web PickerSheet). */
export function PickerSheet({
  label,
  placeholder,
  value,
  groups,
  onChange,
  mono,
}: {
  label: string;
  placeholder: string;
  value: string | null;
  groups: { label?: string; options: PickerOption[] }[];
  onChange: (v: string) => void;
  mono?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const current = groups.flatMap((g) => g.options).find((o) => o.value === value);
  const font = mono ? F.mono : F.sans;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? placeholder}`}
        onPress={() => setOpen(true)}
        style={{ minHeight: 48, borderRadius: R.panel, borderWidth: 1.5, borderColor: C.lineUi, backgroundColor: C.white, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
      >
        <Text style={{ fontFamily: current ? font : F.sans, fontSize: 16, color: current ? C.ink : C.ink3 }}>{current?.label ?? placeholder}</Text>
        <Text style={{ fontFamily: F.sansSemi, fontSize: 14, color: C.cobalt }}>Pilih</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <Pressable accessibilityLabel="Tutup" style={{ flex: 1, backgroundColor: "rgba(23,24,28,0.4)" }} onPress={() => setOpen(false)} />
        <View style={{ maxHeight: "75%", backgroundColor: C.paper, borderTopLeftRadius: R.ticket, borderTopRightRadius: R.ticket, paddingBottom: insets.bottom + 8 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 12 }}>
            <Text style={T.section} accessibilityRole="header">{label}</Text>
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)} style={{ minHeight: 48, minWidth: 48, justifyContent: "center", alignItems: "flex-end" }}>
              <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color: C.cobalt }}>Tutup</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
            {groups.map((g, gi) => (
              <View key={g.label ?? gi} style={{ gap: 6 }}>
                {g.label && <Text style={[T.small, { fontFamily: F.sansSemi }]}>{g.label}</Text>}
                <View style={{ backgroundColor: C.white, borderRadius: R.panel, overflow: "hidden", ...S.l1 }}>
                  {g.options.map((o, i) => {
                    const sel = o.value === value;
                    return (
                      <Pressable
                        key={o.value}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: sel, disabled: !!o.disabled }}
                        accessibilityLabel={[o.label, o.hint].filter(Boolean).join(", ")}
                        disabled={o.disabled}
                        onPress={() => {
                          onChange(o.value);
                          setOpen(false);
                        }}
                        style={({ pressed }) => ({
                          minHeight: 52,
                          paddingHorizontal: 16,
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          borderTopWidth: i ? 1 : 0,
                          borderColor: C.line,
                          backgroundColor: sel ? C.cobaltLt : pressed ? C.sheet : C.white,
                        })}
                      >
                        <Text style={{ fontFamily: font, fontSize: 16, color: o.disabled ? C.ink3 : sel ? C.cobalt : C.ink }}>{o.label}</Text>
                        {o.hint && <Text style={[T.small, o.disabled && { color: C.ink3 }]}>{o.hint}</Text>}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const HELPER: Record<PayMethod, string> = {
  qris: "Scan dengan aplikasi bank atau e-wallet",
  transfer: "Virtual account BCA, BNI, BRI, Permata",
  ewallet: "GoPay, ShopeePay",
};

export function MethodList({ methods, value, onChange }: { methods: PayMethod[]; value: PayMethod | null; onChange: (m: PayMethod) => void }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Metode pembayaran" style={{ gap: 8 }}>
      {methods.map((m) => {
        const on = value === m;
        return (
          <Pressable
            key={m}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(m)}
            style={{ minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: R.panel, backgroundColor: C.white, borderWidth: 2, borderColor: on ? C.ink : "transparent", ...(on ? {} : S.l1) }}
          >
            <View style={{ flex: 1 }}>
              <Text style={[T.body, { fontFamily: F.sansSemi }]}>{METHOD_LABEL[m]}</Text>
              <Text style={T.small}>{HELPER[m]}</Text>
            </View>
            <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? C.ink : C.lineUi, alignItems: "center", justifyContent: "center" }}>
              {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.ink }} />}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SandboxNote() {
  return (
    <Text style={T.small}>
      Mode uji (Sandbox): tidak ada uang asli. Selesaikan pembayaran dengan simulator Midtrans.{" "}
      <Text accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(SIMULATOR_URL)} style={{ fontFamily: F.sansSemi, color: C.cobalt, textDecorationLine: "underline" }}>
        Buka simulator
      </Text>
    </Text>
  );
}

/** "Memeriksa pembayaran" ticket shown while polling. */
export function VerifyCard({ methodName, total }: { methodName: string; total: number }) {
  return (
    <Ticket>
      <Section style={{ alignItems: "center", padding: 24, gap: 12 }}>
        <ActivityIndicator size="large" color={C.cobalt} />
        <Text style={T.section} accessibilityRole="header">Memeriksa pembayaran</Text>
        <Text style={[T.small, { textAlign: "center" }]}>Menunggu konfirmasi dari {methodName}</Text>
      </Section>
      <TearLine />
      <Section style={{ alignItems: "center", gap: 4 }}>
        <Text style={[T.num, { fontSize: 20 }]}>{formatRupiah(total)}</Text>
        <Text style={T.small}>Biasanya kurang dari 1 menit</Text>
      </Section>
    </Ticket>
  );
}

export function TextButton({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={{ minHeight: 48, paddingHorizontal: 12, justifyContent: "center", alignSelf: "center" }}>
      <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color: disabled ? C.lineUi : C.cobalt }}>{title}</Text>
    </Pressable>
  );
}

/** Native destructive confirm (replaces the web Dialog). */
export function confirm(title: string, message: string, okLabel: string, onOk: () => void) {
  Alert.alert(title, message, [
    { text: "Kembali", style: "cancel" },
    { text: okLabel, style: "destructive", onPress: onOk },
  ]);
}
