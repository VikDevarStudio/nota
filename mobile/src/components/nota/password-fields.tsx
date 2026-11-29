import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { PASSWORD_RULES } from "@/lib/auth";
import { C, T } from "@/theme";
import { Field } from "./ui";

/** New password + confirmation with a live rule checklist (same rules as the web). */
export function PasswordFields({ pw, setPw, confirm, setConfirm, label = "Kata sandi" }: { pw: string; setPw: (v: string) => void; confirm: string; setConfirm: (v: string) => void; label?: string }) {
  const [show, setShow] = useState(false);
  const eye = (
    <Pressable accessibilityRole="button" accessibilityLabel={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onPress={() => setShow((s) => !s)} style={{ padding: 12 }}>
      <Text style={[T.small, { color: C.cobalt }]}>{show ? "Sembunyikan" : "Lihat"}</Text>
    </Pressable>
  );
  return (
    <View style={{ gap: 12 }}>
      <Field required label={label} value={pw} onChangeText={setPw} secureTextEntry={!show} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" maxLength={72} right={eye} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 4 }}>
        {PASSWORD_RULES.map((r) => {
          const ok = r.test(pw);
          return (
            <Text key={r.label} style={[T.caption, { width: "50%", color: ok ? C.ok : C.ink3 }]} accessibilityLabel={`${r.label} ${ok ? "terpenuhi" : "belum"}`}>
              {ok ? "✓" : "○"} {r.label}
            </Text>
          );
        })}
      </View>
      <Field
        required
        label="Ulangi kata sandi"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoComplete="new-password"
        maxLength={72}
        error={confirm && confirm !== pw ? "Kata sandi tidak sama" : null}
      />
    </View>
  );
}
