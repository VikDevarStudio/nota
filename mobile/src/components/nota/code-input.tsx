import { useRef, useState, type ComponentRef } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { C, F, R, T } from "@/theme";

/** Must match Supabase → Authentication → Email → "Email OTP Length". */
export const CODE_LENGTH = 8;

/**
 * Boxed one-time-code input. One hidden TextInput holds the value (paste + autofill work);
 * the boxes only draw it. Calls onComplete when every box is filled.
 */
export function CodeInput({ value, onChange, onComplete, error }: { value: string; onChange: (v: string) => void; onComplete: (code: string) => void; error?: string | null }) {
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const [focus, setFocus] = useState(true);
  const half = CODE_LENGTH / 2;
  return (
    <View style={{ gap: 6 }}>
      <Pressable accessible={false} onPress={() => ref.current?.focus()} style={{ flexDirection: "row", justifyContent: "center", gap: 5 }}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const active = focus && (i === value.length || (i === CODE_LENGTH - 1 && value.length === CODE_LENGTH));
          return (
            <View
              key={i}
              style={{
                width: 32,
                height: 48,
                marginLeft: i === half ? 8 : 0,
                borderRadius: R.panel,
                borderWidth: 1.5,
                borderColor: error ? C.errTx : active ? C.cobalt : C.lineUi,
                backgroundColor: C.white,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Text style={{ fontFamily: F.mono, fontSize: 20, color: C.ink }}>{value[i] ?? (active ? "|" : "")}</Text>
            </View>
          );
        })}
      </Pressable>
      <TextInput
        ref={ref}
        value={value}
        autoFocus
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={CODE_LENGTH}
        accessibilityLabel={`Kode verifikasi ${CODE_LENGTH} digit`}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onChangeText={(t) => {
          const v = t.replace(/\D/g, "").slice(0, CODE_LENGTH);
          onChange(v);
          if (v.length === CODE_LENGTH) onComplete(v);
        }}
        caretHidden
        style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
      />
      {error ? <Text style={[T.small, { color: C.errTx, textAlign: "center" }]}>{error}</Text> : null}
    </View>
  );
}
