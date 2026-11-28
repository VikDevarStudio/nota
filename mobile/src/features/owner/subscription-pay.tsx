import { useEffect, useRef, useState } from "react";
import { AppState, Text, View } from "react-native";
import { Button } from "@/components/nota/ui";
import type { PayMethod } from "@/features/customer/data";
import { MethodList } from "@/features/customer/ui";
import { openPayment } from "@/features/customer/pay";
import { api } from "@/lib/api";
import { T } from "@/theme";

/** Pay the next 30 days via Midtrans (sandbox), then re-check; `onChecked` runs after every status check. */
export function SubscriptionPay({ onChecked }: { onChecked: (status: string | null) => void }) {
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
    onChecked(r.status);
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

  return (
    <View style={{ gap: 12 }}>
      <MethodList methods={["qris", "transfer", "ewallet"]} value={method} onChange={setMethod} />
      {msg && <Text accessibilityLiveRegion="polite" style={T.small}>{msg}</Text>}
      <Button title={busy ? "Memproses…" : "Bayar Rp 249.000 · 30 hari"} loading={busy} onPress={pay} />
      <Button title="Saya sudah bayar, cek status" variant="secondary" disabled={busy} onPress={check} />
    </View>
  );
}
