import { Image } from "expo-image";
import { Text, View } from "react-native";
import { APP } from "@/lib/api";
import { C, T } from "@/theme";

/** Nota receipt mark + wordmark ("Nota Resto" in the owner app). */
export function Brand({ size = 40 }: { size?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }} accessibilityRole="header" accessibilityLabel={APP === "owner" ? "Nota Resto" : "Nota"}>
      <Image source={require("@/assets/images/logo.png")} style={{ width: size, height: size, borderRadius: size * 0.22 }} />
      <Text style={T.section}>
        Nota{APP === "owner" && <Text style={{ color: C.cobalt }}> Resto</Text>}
      </Text>
    </View>
  );
}
