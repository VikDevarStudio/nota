import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { Button, ErrorText, Loading } from "@/components/nota/ui";
import { isPaid, methodLabel, must, ORDER_SELECT, useLive, type Order, type OrderStatus } from "@/features/customer/data";
import { confirm, DepositLine, PaidStamp, Row, Screen, Section, StatusMark, TearLine, Ticket, TotalRow } from "@/features/customer/ui";
import { api } from "@/lib/api";
import { formatJam, formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { C, F, R, T } from "@/theme";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "baru", label: "Baru" },
  { status: "diproses", label: "Diproses" },
  { status: "siap", label: "Siap" },
  { status: "selesai", label: "Selesai" },
];

function StatusSteps({ status }: { status: OrderStatus }) {
  const current = STEPS.findIndex((s) => s.status === status);
  const finished = status === "selesai";
  return (
    <View style={{ flexDirection: "row" }} accessibilityLabel={`Tahap pesanan: ${STEPS[current]?.label ?? status}`}>
      {STEPS.map((s, i) => {
        const done = i < current || finished;
        const now = i === current && !finished;
        return (
          <View key={s.status} style={{ flex: 1, alignItems: "center", gap: 6 }}>
            {i < STEPS.length - 1 && <View style={{ position: "absolute", top: 11, left: "50%", width: "100%", height: 2, backgroundColor: done ? C.cobalt : C.line }} />}
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: done || now ? C.cobalt : C.line,
                borderWidth: now ? 4 : 0,
                borderColor: C.cobaltLt,
              }}
            >
              {done && <Text style={{ color: C.white, fontSize: 12, fontFamily: F.sansSemi }}>✓</Text>}
            </View>
            <Text style={[T.caption, now ? { fontFamily: F.sansSemi, color: C.ink } : { fontFamily: F.sansMedium, color: C.ink2 }]}>{s.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function PesananDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: o, error: loadError, reload } = useLive(
    `order-${id}`,
    async () => must(await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle()) as Order | null,
    [
      { table: "orders", filter: `id=eq.${id}` },
      { table: "payments", filter: `order_id=eq.${id}` },
    ],
  );
  if (o === undefined) return loadError ? <Screen><ErrorText>{loadError}</ErrorText></Screen> : <Loading />;
  if (!o) return <Screen><Text style={T.body}>Pesanan tidak ditemukan.</Text></Screen>;

  const cancelled = o.status === "dibatalkan";
  const paid = isPaid(o);
  const paidPayment = o.payments.find((p) => p.status === "lunas");
  const canPay = !paid && !cancelled && o.status !== "selesai";

  function cancel() {
    confirm(`Batalkan pesanan ${o!.code}?`, "Pesanan yang sudah dibatalkan tidak bisa dikembalikan.", "Ya, batalkan", async () => {
      setCancelling(true);
      setError(null);
      const res = await api("cancelMyOrder", { orderId: o!.id });
      setCancelling(false);
      if (!res.ok) setError(res.error ?? "Pesanan tidak bisa dibatalkan.");
      reload();
    });
  }

  return (
    <Screen onRefresh={reload}>
      <Ticket>
        <Section style={{ gap: 12 }}>
          <Row
            left={
              o.type === "dine_in" && o.table ? (
                <View style={{ backgroundColor: C.ink, borderRadius: R.badge, paddingHorizontal: 12, paddingVertical: 6 }}>
                  <Text style={[T.num, { color: C.white, fontSize: 18 }]}>Meja {o.table.number}</Text>
                </View>
              ) : (
                <View style={{ backgroundColor: C.sheet, borderRadius: R.badge, paddingHorizontal: 12, paddingVertical: 6 }}>
                  <Text style={[T.body, { fontFamily: F.sansSemi }]}>Bawa pulang</Text>
                </View>
              )
            }
            right={<StatusMark status={o.status} />}
          />
          <View style={{ gap: 2 }}>
            <Text style={[T.num, { fontSize: 20 }]}>{o.code}</Text>
            <Text style={T.sub}>{o.restaurant?.name}</Text>
            <Text style={T.small}>Dibuat {formatJam(o.created_at)}</Text>
          </View>
          {!cancelled && <StatusSteps status={o.status} />}
        </Section>
        <TearLine />
        <Section>
          {o.items.map((it) => (
            <Row
              key={it.id}
              left={<Text style={[T.body, { flex: 1 }]}>{it.qty} × {it.name}</Text>}
              right={<Text style={T.num}>{formatRupiah(it.subtotal ?? it.unit_price * it.qty)}</Text>}
            />
          ))}
          {o.note && <Text style={T.small}>Catatan: {o.note}</Text>}
        </Section>
        <TearLine />
        <Section style={{ gap: 12 }}>
          <DepositLine discount={o.discount} />
          <TotalRow amount={o.total} />
          {paid ? (
            <View style={{ gap: 6 }}>
              <PaidStamp paid />
              <Text style={T.small}>
                Dibayar lewat {methodLabel(paidPayment?.method)}
                {paidPayment?.paid_at ? ` · ${formatJam(paidPayment.paid_at)}` : ""}
              </Text>
            </View>
          ) : (
            !cancelled && <PaidStamp paid={false} />
          )}
          {cancelled && o.cancel_reason && <Text style={T.small}>Alasan: {o.cancel_reason}</Text>}
          <ErrorText>{error}</ErrorText>
          {canPay && <Button title="Bayar sekarang" variant="dark" onPress={() => router.push(`/bayar/${o.id}`)} />}
          {o.status === "baru" && !paid && <Button title={cancelling ? "Membatalkan..." : "Batalkan pesanan"} variant="destructive" loading={cancelling} onPress={cancel} />}
        </Section>
      </Ticket>
    </Screen>
  );
}
