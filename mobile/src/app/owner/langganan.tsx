import { useEffect, useRef, useState } from "react";
import { AppState, Text, View } from "react-native";
import { Button, Card, ErrorText, Loading, Pill, Stamp } from "@/components/nota/ui";
import type { PayMethod } from "@/features/customer/data";
import { MethodList } from "@/features/customer/ui";
import { openPayment } from "@/features/customer/pay";
import { fmtDate, SUB_PRICE, useSubscription } from "@/features/owner/subscription";
import { OwnerPage, SectionTitle } from "@/features/owner/ui";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { C, F, T } from "@/theme";

const STATUS: Record<string, string> = { lunas: "Lunas", belum_bayar: "Menunggu", gagal: "Gagal", kedaluwarsa: "Kedaluwarsa" };

/** Mirrors web /owner/langganan: status, pay the next 30 days via Midtrans (sandbox), history. */
export default function Langganan() {
  const { data: sub, error, refresh, refreshing, pull } = useSubscription();
  const [method, setMethod] = useState<PayMethod>("qris");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const awaiting = useRef(false); // a Midtrans page was opened and not yet confirmed

  async function check() {
    setBusy(true);
    const r = await api<{ status: string | null }>("checkSubscription", {});
    setBusy(false);
    if (!r.ok) return setMsg(r.error);
    if (r.status === "lunas") awaiting.current = false;
    setMsg(r.status === "lunas" ? "Pembayaran diterima. Langganan diperpanjang 30 hari." : "Belum ada pembayaran yang masuk.");
    refresh();
  }
  const checkRef = useRef(check);
  checkRef.current = check;

  // Android's openBrowserAsync resolves right away, so also re-check when the owner comes back to the app.
  useEffect(() => {
    const s = AppState.addEventListener("change", (st) => st === "active" && awaiting.current && checkRef.current());
    return () => s.remove();
  }, []);

  async function pay() {
    setMsg(null);
    setBusy(true);
    const r = await api<{ redirectUrl: string | null; status: string | null }>("paySubscription", { method });
    setBusy(false);
    if (!r.ok) return setMsg(r.error);
    if (!r.redirectUrl) return check();
    awaiting.current = true;
    await openPayment(r.redirectUrl);
    await check();
  }

  if (sub === undefined) return error ? <OwnerPage header onRefresh={pull} refreshing={refreshing}><ErrorText>{error}</ErrorText></OwnerPage> : <Loading />;
  if (!sub) return <OwnerPage header><Text style={T.body}>Restoran belum dibuat.</Text></OwnerPage>;
  return (
    <OwnerPage header onRefresh={pull} refreshing={refreshing}>
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <Text style={T.sub}>Nota untuk restoran</Text>
          {sub.state === "berakhir" ? <Stamp tone="error">Berakhir</Stamp> : sub.state === "trial" ? <Pill tone="cobalt">Masa coba</Pill> : <Stamp tone="ok">Aktif</Stamp>}
        </View>
        <Text style={[T.body, { color: C.ink2 }]}>
          {sub.state === "berakhir"
            ? "Restoran tidak menerima pesanan dan reservasi baru sampai langganan diperpanjang."
            : `${sub.state === "trial" ? "Masa coba gratis" : "Aktif"} sampai ${fmtDate(sub.activeUntil)} (${sub.daysLeft} hari lagi).`}
        </Text>
        <Text style={T.small}>
          <Text style={[T.num, { fontSize: 13 }]}>{formatRupiah(SUB_PRICE)}</Text> per 30 hari, per outlet. Tanpa perpanjangan otomatis: kamu bayar sendiri tiap periode,
          dan membayar lebih awal tetap menambah 30 hari setelah masa aktif sekarang. Pelanggan tidak dikenai biaya apa pun.
        </Text>
      </Card>

      <MethodList methods={["qris", "transfer", "ewallet"]} value={method} onChange={setMethod} />
      {msg && <Text accessibilityLiveRegion="polite" style={T.small}>{msg}</Text>}
      <Button title={busy ? "Memproses…" : "Bayar Rp 249.000 · 30 hari"} loading={busy} onPress={pay} />
      <Button title="Saya sudah bayar, cek status" variant="secondary" disabled={busy} onPress={check} />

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
