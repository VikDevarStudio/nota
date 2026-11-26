import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { Button, Card, Empty, ErrorText, Field, Loading, Stamp } from "@/components/nota/ui";
import { api } from "@/lib/api";
import { customerLabel, formatJam, formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { isPaid, METHOD_LABEL, must, ORDER_SELECT, paidPayment, useLive, type Order } from "@/features/owner/data";
import { OrderStatusMark, OwnerPage, Sep, TableBadge, TakeawayBadge } from "@/features/owner/ui";
import { C, F, T } from "@/theme";

type Active = "baru" | "diproses" | "siap";
const NEXT: Record<Active, { to: "diproses" | "siap" | "selesai"; label: string }> = {
  baru: { to: "diproses", label: "Terima dan proses" },
  diproses: { to: "siap", label: "Tandai siap" },
  siap: { to: "selesai", label: "Tandai selesai" },
};

function stateLine(o: Order) {
  switch (o.status) {
    case "baru":
      return "Pesanan baru. Terima untuk mulai diproses.";
    case "diproses":
      return "Sedang diproses dapur.";
    case "siap":
      return "Siap diambil / diantar ke meja.";
    case "selesai":
      return "Selesai.";
    case "dibatalkan":
      return `Dibatalkan: ${o.cancel_reason ?? "tanpa alasan"}`;
  }
}

/** FR-05: owner order detail. Status changes go through the server bridge (it closes open Midtrans bills on cancel). */
export default function PesananDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, refresh, refreshing, pull } = useLive(
    async () => must(await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle()) as Order | null,
    [
      { table: "orders", filter: `id=eq.${id}` },
      { table: "payments", filter: `order_id=eq.${id}` },
    ],
  );
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  if (data === undefined) return error ? <OwnerPage header><ErrorText>{error}</ErrorText></OwnerPage> : <Loading />;
  if (!data) return <OwnerPage header><Empty title="Pesanan tidak ditemukan." /></OwnerPage>;
  const o = data;
  const paid = isPaid(o);
  const active = o.status === "baru" || o.status === "diproses" || o.status === "siap";
  const canCancel = o.status === "baru" || o.status === "diproses";

  async function run(to: "diproses" | "siap" | "selesai" | "dibatalkan") {
    setBusy(true);
    setActionError(null);
    const r = await api("setOrderStatus", { orderId: o.id, status: to, reason: to === "dibatalkan" ? reason.trim() || undefined : undefined });
    setBusy(false);
    if (!r.ok) return setActionError(r.error ?? "Gagal mengubah status. Coba lagi.");
    setCancelling(false);
    refresh();
  }
  function confirmCancel() {
    Alert.alert(
      "Batalkan pesanan?",
      paid ? "Pesanan ini sudah dibayar. Dana dikembalikan ke pelanggan." : "Pesanan ini akan dibatalkan.",
      [
        { text: "Kembali", style: "cancel" },
        { text: "Ya, batalkan", style: "destructive", onPress: () => run("dibatalkan") },
      ],
    );
  }

  const p = paidPayment(o);
  const footer = active && (
    <>
      {o.status === "baru" && !paid && <Text style={[T.small, { color: C.warnTx }]}>Pesanan belum dibayar</Text>}
      <ErrorText>{actionError}</ErrorText>
      {cancelling ? (
        <>
          <Field label="Alasan (opsional)" value={reason} onChangeText={setReason} maxLength={200} autoFocus />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button title="Kembali" variant="secondary" style={{ flex: 1 }} disabled={busy} onPress={() => setCancelling(false)} />
            <Button title={busy ? "Membatalkan…" : "Ya, batalkan"} variant="destructive" style={{ flex: 1 }} loading={busy} onPress={confirmCancel} />
          </View>
        </>
      ) : (
        <>
          {canCancel && <Button title="Batalkan pesanan" variant="destructive" disabled={busy} onPress={() => setCancelling(true)} />}
          <Button title={busy ? "Menyimpan…" : NEXT[o.status as Active].label} loading={busy} onPress={() => run(NEXT[o.status as Active].to)} />
        </>
      )}
    </>
  );

  return (
    <OwnerPage header onRefresh={pull} refreshing={refreshing} footer={footer || undefined}>
      <Card style={{ padding: 0 }}>
        <View style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            {o.type === "dine_in" && o.table ? <TableBadge number={o.table.number} /> : <TakeawayBadge />}
            <OrderStatusMark status={o.status} />
          </View>
          <View style={{ gap: 2 }}>
            <Text style={[T.num, { fontSize: 20 }]}>{o.code}</Text>
            <Text style={T.small}>
              {customerLabel(o.customer)} · Dibuat {formatJam(o.created_at)}
            </Text>
          </View>
        </View>
        <Sep />
        <View style={{ padding: 16, gap: 8 }}>
          {o.items.map((it) => (
            <View key={it.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
              <Text style={[T.body, { flex: 1 }]}>
                {it.qty} × {it.name}
              </Text>
              <Text style={T.num}>{formatRupiah(it.subtotal ?? it.unit_price * it.qty)}</Text>
            </View>
          ))}
          {o.note && <Text style={T.small}>Catatan: {o.note}</Text>}
        </View>
        <Sep />
        <View style={{ padding: 16, gap: 12 }}>
          {o.discount > 0 && (
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={[T.small, { color: C.ok }]}>Potongan deposit reservasi</Text>
              <Text style={[T.num, { color: C.ok, fontSize: 13 }]}>-{formatRupiah(o.discount)}</Text>
            </View>
          )}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={[T.body, { fontFamily: F.sansSemi }]}>Total</Text>
            <Text style={[T.num, { fontSize: 20 }]}>{formatRupiah(o.total)}</Text>
          </View>
          {o.status !== "dibatalkan" && (
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <Text style={[T.small, { fontFamily: F.sansMedium, color: paid ? C.ok : C.ink2, flex: 1 }]}>
                {paid ? (p ? `Dibayar lewat ${METHOD_LABEL[p.method]}${p.paid_at ? ` · ${formatJam(p.paid_at)}` : ""}` : "Sudah dibayar") : "Menunggu pembayaran"}
              </Text>
              <Stamp tone={paid ? "ok" : "error"}>{paid ? "Lunas" : "Belum bayar"}</Stamp>
            </View>
          )}
        </View>
      </Card>
      <Text style={T.small}>{stateLine(o)}</Text>
    </OwnerPage>
  );
}
