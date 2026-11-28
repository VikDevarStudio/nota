import { Text, View } from "react-native";
import { Card, ErrorText, Loading, Pill, Stamp } from "@/components/nota/ui";
import { fmtDate, SUB_PRICE, useSubscription } from "@/features/owner/subscription";
import { SubscriptionPay } from "@/features/owner/subscription-pay";
import { OwnerPage, SectionTitle } from "@/features/owner/ui";
import { formatRupiah } from "@/lib/format";
import { C, F, T } from "@/theme";

const STATUS: Record<string, string> = { lunas: "Lunas", belum_bayar: "Menunggu", gagal: "Gagal", kedaluwarsa: "Kedaluwarsa" };

/** Mirrors web /owner/langganan: status, pay the next 30 days via Midtrans (sandbox), history. */
export default function Langganan() {
  const { data: sub, error, refresh, refreshing, pull } = useSubscription();

  if (sub === undefined) return error ? <OwnerPage header onRefresh={pull} refreshing={refreshing}><ErrorText>{error}</ErrorText></OwnerPage> : <Loading />;
  if (!sub) return <OwnerPage header><Text style={T.body}>Restoran belum dibuat.</Text></OwnerPage>;
  return (
    <OwnerPage header onRefresh={pull} refreshing={refreshing}>
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Text style={T.sub}>Nota untuk restoran</Text>
          {sub.state === "berakhir" ? (
            <Stamp tone="error">Berakhir</Stamp>
          ) : sub.state === "belum" ? (
            <Stamp tone="neutral">Belum aktif</Stamp>
          ) : sub.state === "trial" ? (
            <Pill tone="cobalt">Masa coba</Pill>
          ) : (
            <Stamp tone="ok">Aktif</Stamp>
          )}
        </View>
        <Text style={[T.body, { color: C.ink2 }]}>
          {sub.state === "berakhir"
            ? "Restoran tidak menerima pesanan dan reservasi baru sampai langganan diperpanjang."
            : sub.state === "belum" || !sub.activeUntil
              ? "Langganan belum dimulai. Restoran belum menerima pesanan sampai kamu mulai coba gratis atau berlangganan."
              : `${sub.state === "trial" ? "Masa coba gratis" : "Aktif"} sampai ${fmtDate(sub.activeUntil)} (${sub.daysLeft} hari lagi).`}
        </Text>
        <Text style={T.small}>
          <Text style={[T.num, { fontSize: 13 }]}>{formatRupiah(SUB_PRICE)}</Text> per 30 hari, per outlet. Tanpa perpanjangan otomatis: kamu bayar sendiri tiap periode,
          dan membayar lebih awal tetap menambah 30 hari setelah masa aktif sekarang. Pelanggan tidak dikenai biaya apa pun.
        </Text>
      </Card>

      <SubscriptionPay onChecked={refresh} />

      {sub.history.length > 0 && (
        <Card style={{ gap: 8 }}>
          <SectionTitle>Riwayat tagihan</SectionTitle>
          {sub.history.map((h, i) => (
            <View key={h.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 12, paddingTop: i ? 8 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
              <Text style={T.small}>{fmtDate(h.paid_at ?? h.created_at)}</Text>
              <Text style={[T.num, { fontSize: 13 }]}>{formatRupiah(h.amount)}</Text>
              <Text style={[T.small, { fontFamily: F.sansMedium }]}>{STATUS[h.status] ?? h.status}</Text>
            </View>
          ))}
        </Card>
      )}
      <Text style={T.caption}>Mode uji: pembayaran berjalan di Midtrans sandbox, tidak ada uang sungguhan yang ditarik.</Text>
    </OwnerPage>
  );
}
