import { useState, type ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type PressableProps, type TextInputProps, type ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { C, F, R, S, T } from "@/theme";

/** Nota UI kit for React Native (same tokens as the web components). Touch targets ≥ 48dp. */

type ButtonVariant = "primary" | "secondary" | "dark" | "destructive" | "ghost";
const BG: Record<ButtonVariant, string> = { primary: C.cobalt, secondary: C.cobaltLt, dark: C.ink, destructive: C.errTint, ghost: "transparent" };
const FG: Record<ButtonVariant, string> = { primary: C.white, secondary: C.cobalt, dark: C.white, destructive: C.errTx, ghost: C.cobalt };

export function Button({
  title,
  variant = "primary",
  loading,
  disabled,
  style,
  icon,
  ...rest
}: { title: string; variant?: ButtonVariant; loading?: boolean; icon?: ReactNode; style?: ViewStyle } & Omit<PressableProps, "style">) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      style={({ pressed }) => [
        { minHeight: 48, borderRadius: R.pill, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
        { backgroundColor: off && variant !== "ghost" ? C.sheet : BG[variant], opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
      {...rest}
    >
      {loading ? <ActivityIndicator color={FG[variant]} /> : icon}
      <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color: off && variant !== "ghost" ? C.lineUi : FG[variant] }}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, error, helper, right, style, ...rest }: { label: string; error?: string | null; helper?: string; right?: ReactNode } & TextInputProps) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={[T.small, { fontFamily: F.sansMedium }]}>{label}</Text>
      <View
        style={{
          minHeight: 48,
          borderRadius: R.panel,
          borderWidth: 1.5,
          borderColor: error ? C.errTx : focus ? C.cobalt : C.lineUi,
          backgroundColor: rest.editable === false ? C.sheet : C.white,
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={C.ink3}
          onFocus={(e) => (setFocus(true), rest.onFocus?.(e))}
          onBlur={(e) => (setFocus(false), rest.onBlur?.(e))}
          style={[{ flex: 1, paddingHorizontal: 16, paddingVertical: 12, fontFamily: F.sans, fontSize: 16, color: C.ink }, style]}
          {...rest}
        />
        {right}
      </View>
      {(error || helper) && <Text style={[T.small, error ? { color: C.errTx } : null]}>{error ?? helper}</Text>}
    </View>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const base: ViewStyle = { backgroundColor: C.surface, borderRadius: R.ticket, padding: 16, ...S.l2 };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [base, { opacity: pressed ? 0.9 : 1 }, style]}>
      {children}
    </Pressable>
  );
}

export function Stamp({ tone = "error", children }: { tone?: "error" | "ok" | "warn" | "neutral"; children: string }) {
  const color = { error: C.stamp, ok: C.ok, warn: C.warnTx, neutral: C.ink2 }[tone];
  return (
    <View style={{ borderWidth: 1.5, borderColor: color, borderRadius: R.stamp, paddingHorizontal: 6, paddingVertical: 2, alignSelf: "flex-start" }}>
      <Text style={{ fontFamily: F.sansSemi, fontSize: 11, letterSpacing: 0.6, color }}>{children.toUpperCase()}</Text>
    </View>
  );
}

export function Pill({ children, tone = "neutral" }: { children: string; tone?: "neutral" | "cobalt" | "ok" | "hl" }) {
  const [bg, fg] = { neutral: [C.sheet, C.ink2], cobalt: [C.cobaltLt, C.cobalt], ok: [C.okTint, C.ok], hl: [C.hlTint, C.warnTx] }[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: "flex-start" }}>
      <Text style={{ fontFamily: F.sansSemi, fontSize: 12, color: fg }}>{children}</Text>
    </View>
  );
}

/** Shrinks its content above the keyboard so focused inputs and pinned footers stay visible. */
export function Keyboard({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      {children}
    </KeyboardAvoidingView>
  );
}

/** Scrolling page on paper background with safe-area top padding (tabs handle the bottom). */
export function Page({ children, scroll = true, title, edges = ["top"] }: { children: ReactNode; scroll?: boolean; title?: string; edges?: ("top" | "bottom")[] }) {
  const inner = (
    <>
      {title && <Text style={[T.title, { marginBottom: 4 }]}>{title}</Text>}
      {children}
    </>
  );
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: C.paper }}>
      <Keyboard>
        {scroll ? (
          <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
            {inner}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, padding: 16, gap: 16 }}>{inner}</View>
        )}
      </Keyboard>
    </SafeAreaView>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <Text accessibilityRole="alert" style={[T.small, { color: C.errTx }]}>
      {children}
    </Text>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.paper }} accessibilityLabel="Memuat">
      <ActivityIndicator size="large" color={C.cobalt} />
    </View>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={{ alignItems: "flex-start", gap: 12, paddingVertical: 24 }}>
      <Text style={T.body}>{title}</Text>
      {children}
    </View>
  );
}
