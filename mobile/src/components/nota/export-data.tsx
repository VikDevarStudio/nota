import { useState } from "react";
import { Alert, Share } from "react-native";
import { api } from "@/lib/api";
import { Button } from "./ui";

/** "Unduh data saya": fetches the user's data as JSON via the server and hands it to the share sheet. */
export function ExportDataButton() {
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    const r = await api<{ data: unknown }>("exportData", {});
    setBusy(false);
    if (!r.ok) return Alert.alert("Gagal", r.error);
    try {
      await Share.share({ title: "Data Nota saya", message: JSON.stringify(r.data, null, 2) });
    } catch {
      Alert.alert("Gagal", "Data tidak bisa dibagikan. Coba lagi.");
    }
  }
  return <Button title={busy ? "Menyiapkan…" : "Unduh data saya"} variant="secondary" loading={busy} onPress={run} />;
}
