import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { Button, Card, ErrorText } from "@/components/nota/ui";
import { supabase } from "@/lib/supabase";
import { TableAddForm, TableRow } from "@/features/owner/forms";
import { bumpSetup, must, useLive, type DiningTable } from "@/features/owner/data";
import { useMyRestaurant } from "@/features/owner/restaurant";
import { OwnerPage, SectionTitle, SetupHeader } from "@/features/owner/ui";

export default function SetupMeja() {
  const { r, reload } = useMyRestaurant();
  const [busy, setBusy] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const { data, error, refresh } = useLive(async () => must(await supabase.from("tables").select("*").eq("restaurant_id", r.id).order("number")) as DiningTable[]);
  const tables = data ?? [];
  const nextNumber = tables.reduce((m, t) => Math.max(m, t.number), 0) + 1;

  async function finish() {
    setBusy(true);
    setFinishError(null);
    const err = await bumpSetup(r, 3);
    if (err) setFinishError(err);
    else await reload(); // setup_step 3 flips the owner guard to the tabs
    setBusy(false);
  }

  return (
    <OwnerPage>
      <SetupHeader step={3} title="Meja restoran" />
      <ErrorText>{error}</ErrorText>
      <Card style={{ gap: 12 }}>
        <SectionTitle>Tambah meja</SectionTitle>
        <TableAddForm key={nextNumber} restaurant={r} nextNumber={nextNumber} onAdded={refresh} />
      </Card>
      {tables.length > 0 && (
        <View style={{ gap: 8 }}>
          <SectionTitle>{`Meja yang sudah ditambah (${tables.length})`}</SectionTitle>
          {tables.map((t) => (
            <TableRow key={t.id} table={t} onChanged={refresh} />
          ))}
        </View>
      )}
      <ErrorText>{finishError}</ErrorText>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button title="Kembali" variant="secondary" style={{ flex: 1 }} onPress={() => router.replace("/owner/setup/menu")} />
        <Button title={busy ? "Menyelesaikan…" : "Selesai"} loading={busy} style={{ flex: 1 }} disabled={tables.length === 0} onPress={finish} />
      </View>
    </OwnerPage>
  );
}
