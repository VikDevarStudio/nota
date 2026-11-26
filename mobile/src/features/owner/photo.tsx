import { photoUri } from "@/lib/api";
import { randomUUID } from "expo-crypto";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ErrorText } from "@/components/nota/ui";
import { supabase } from "@/lib/supabase";
import { C, F, R, T } from "@/theme";

const MAX_PHOTO = 2 * 1024 * 1024;
const MAX_SIDE = 1200;

/** Opens the library and returns a resized JPEG (max 1200px, ~0.8) as a local uri, or null when cancelled. */
async function pickPhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1 });
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  const ctx = ImageManipulator.manipulate(a.uri);
  if (Math.max(a.width, a.height) > MAX_SIDE) ctx.resize(a.width >= a.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  const img = await ctx.renderAsync();
  const out = await img.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return out.uri;
}

/** Uploads to bucket menu-photos under "<restaurant_id>/" (storage RLS checks ownership); returns the public URL. */
export async function uploadPhoto(restaurantId: string, uri: string): Promise<string> {
  const body = await (await fetch(uri)).arrayBuffer();
  if (body.byteLength > MAX_PHOTO) throw new Error("Foto maksimal 2 MB.");
  const path = `${restaurantId}/${randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("menu-photos").upload(path, body, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error("Foto gagal diunggah.");
  return supabase.storage.from("menu-photos").getPublicUrl(path).data.publicUrl;
}

/** Photo slot: shows the saved URL or the newly picked local file; upload happens on save. */
export function PhotoPicker({ label, emptyLabel, url, picked, onPick }: { label?: string; emptyLabel: string; url?: string | null; picked: string | null; onPick: (uri: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const shown = picked ?? url;
  async function choose() {
    setError(null);
    try {
      const uri = await pickPhoto();
      if (uri) onPick(uri);
    } catch {
      setError("Foto tidak bisa dibuka. Coba foto lain.");
    }
  }
  return (
    <View style={{ gap: 6 }}>
      {label && <Text style={[T.small, { fontFamily: F.sansMedium }]}>{label}</Text>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={shown ? "Ganti foto" : emptyLabel}
        onPress={choose}
        style={({ pressed }) => ({
          height: 160,
          borderRadius: R.panel,
          borderWidth: shown ? 0 : 1.5,
          borderStyle: "dashed",
          borderColor: C.lineUi,
          backgroundColor: C.sheet,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.85 : 1,
        })}
      >
        {shown ? (
          <>
            <Image source={{ uri: photoUri(shown) }} style={{ position: "absolute", inset: 0 }} contentFit="cover" accessibilityIgnoresInvertColors />
            <View style={{ position: "absolute", right: 8, bottom: 8, backgroundColor: C.white, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 6 }}>
              <Text style={{ fontFamily: F.sansSemi, fontSize: 13, color: C.ink }}>Ganti foto</Text>
            </View>
          </>
        ) : (
          <Text style={{ fontFamily: F.sansSemi, fontSize: 15, color: C.cobalt }}>{emptyLabel}</Text>
        )}
      </Pressable>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

export function Thumb({ url }: { url: string | null }) {
  return url ? (
    <Image source={{ uri: photoUri(url) }} style={{ width: 48, height: 48, borderRadius: R.badge }} contentFit="cover" accessibilityIgnoresInvertColors />
  ) : (
    <View style={{ width: 48, height: 48, borderRadius: R.badge, backgroundColor: C.sheet }} />
  );
}
