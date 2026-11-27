import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { Button, ErrorText, Loading, Stamp } from "@/components/nota/ui";
import { isPaid, latestOf, MAX_PAYMENT_ATTEMPTS, methodLabel, must, ORDER_SELECT, payMethods, useLive, type Order, type PayMethod, type PayStatus } from "@/features/customer/data";
import { openPayment, usePoll } from "@/features/customer/pay";
import { MethodList, Row, SandboxNote, Screen, Section, TearLine, TextButton, Ticket, TotalRow, VerifyCard } from "@/features/customer/ui";
import { api } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { C, T } from "@/theme";

type View_ = "init" | "pilih" | "verifikasi" | "gagal";
const FRESH_MS = 15 * 60 * 1000;

/** Back to the receipt (it refetches on focus); replace only when opened without a back stack. */
function toReceipt(id: string) {
  if (router.canGoBack()) router.back();
  else router.replace(`/(customer)/pesanan/${id}`);
}

export default function Bayar() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { data, error: loadError } = useLive(`bayar-${orderId}`, async () => {
    const order = must(await supabase.from("orders").select(ORDER_SELECT).eq("id", orderId).maybeSingle()) as Order | null;
    return order ? { order, methods: await payMethods(order.restaurant_id) } : null;
  }, [{ table: "payments", filter: `order_id=eq.${orderId}` }]);
  if (data === undefined) return loadError ? <Screen><ErrorText>{loadError}</ErrorText></Screen> : <Loading />;
  if (!data) return <Screen><Text style={T.body}>Pesanan tidak ditemukan.</Text></Screen>;
  if (data.order.status === "dibatalkan")
    return (
      <Screen>
        <Text style={T.section}>Pesanan ini dibatalkan</Text>
        <Text style={[T.body, { color: C.ink2 }]}>{data.order.cancel_reason ?? "Pesanan sudah tidak bisa dibayar."}</Text>
        <Button title="Kembali ke pesanan" onPress={() => toReceipt(orderId)} />
      </Screen>
    );
  return <PayView order={data.order} methods={data.methods} />;
}

function PayView({ order, methods }: { order: Order; methods: PayMethod[] }) {
  const latest = latestOf(order);
  const [view, setView] = useState<View_>("init");
  const [attempts, setAttempts] = useState(order.payment_attempts);
  const [status, setStatus] = useState<PayStatus | null>(latest?.status ?? null);
  const [method, setMethod] = useState<PayMethod | null>(() => {
    const m = latest?.method as PayMethod | undefined;
    return m && methods.includes(m) ? m : (methods[0] ?? null);
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const busyRef = useRef(false);
  const left = useRef(false);
  // Poll, AppState and refetch can all see "paid" at once; leave only once (router.back twice would pop the receipt too).
  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    toReceipt(order.id);
  }, [order.id]);

  // The order is refetched on focus/foreground: leave as soon as it shows paid.
  useEffect(() => {
    if (isPaid(order)) leave();
  }, [order, leave]);

  // First view depends on the current time (a fresh unpaid bill → keep verifying).
  useEffect(() => {
    if (isPaid(order)) return;
    const exhausted = order.payment_attempts >= MAX_PAYMENT_ATTEMPTS;
    const fresh = latest?.status === "belum_bayar" && Date.now() - Date.parse(latest.created_at) < FRESH_MS;
    setView(fresh ? "verifikasi" : latest && (latest.status === "gagal" || latest.status === "kedaluwarsa" || exhausted) ? "gagal" : "pilih");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Returns true when polling should stop. */
  const check = useCallback(async () => {
    const res = await api<{ status: PayStatus | null; attempts: number }>("checkPayment", { orderId: order.id });
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    setError(null);
    setAttempts(res.attempts);
    if (res.status === "lunas") {
      leave();
      return true;
    }
    if (res.status === "gagal" || res.status === "kedaluwarsa") {
      setStatus(res.status);
      setView("gagal");
      return true;
    }
    return false;
  }, [order.id, leave]);

  const [timedOut, setTimedOut] = usePoll(view === "verifikasi", check);

  async function manualCheck() {
    if (checking) return;
    setChecking(true);
    setTimedOut(false);
    await check();
    setChecking(false);
  }

  async function pay(m: PayMethod | null) {
    if (!m || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const res = await api<{ redirectUrl: string | null; status: PayStatus }>("payOrder", { orderId: order.id, method: m });
    busyRef.current = false;
    setBusy(false);
    if (!res.ok) return setError(res.error);
    if (res.status === "lunas") return leave();
    if (!res.redirectUrl) return setError("Halaman pembayaran belum tersedia. Coba lagi.");
    setView("verifikasi");
    await openPayment(res.redirectUrl);
    await check(); // user closed the browser: ask Midtrans right away
  }

  if (view === "init") return <Loading />;
  const exhausted = attempts >= MAX_PAYMENT_ATTEMPTS;
  const methodName = methodLabel(method ?? latest?.method);
  const changeMethod = () => (setError(null), setView("pilih"));

  if (view === "verifikasi")
    return (
      <Screen>
        <VerifyCard methodName={methodName} total={order.total} />
        {timedOut && <Text style={T.small}>Belum ada konfirmasi. Tekan "Saya sudah bayar, cek status" untuk memeriksa lagi.</Text>}
        <ErrorText>{error}</ErrorText>
        <View style={{ gap: 4 }}>
          <Button title={checking ? "Memeriksa..." : "Saya sudah bayar, cek status"} loading={checking} onPress={manualCheck} />
          {latest?.redirect_url && latest.status === "belum_bayar" && (
            <TextButton title="Buka halaman pembayaran" onPress={() => openPayment(latest.redirect_url!).then(manualCheck)} />
          )}
          {!exhausted && methods.length > 0 && <TextButton title="Ganti metode" onPress={changeMethod} />}
        </View>
        <SandboxNote />
      </Screen>
    );

  if (view === "gagal") {
    const expired = status === "kedaluwarsa";
    return (
      <Screen>
        <Ticket>
          <Section style={{ alignItems: "center", padding: 24, gap: 12 }}>
            <Text style={T.section} accessibilityRole="header">{expired ? "Waktu pembayaran habis" : "Pembayaran gagal"}</Text>
            <Stamp tone="error">Belum bayar</Stamp>
            <Text style={[T.small, { textAlign: "center" }]}>
              {exhausted
                ? `Batas ${MAX_PAYMENT_ATTEMPTS} kali percobaan habis. Pesanan dibatalkan otomatis.`
                : expired
                  ? "Tagihan sudah kedaluwarsa. Coba bayar lagi untuk membuat tagihan baru."
                  : "Pembayaran tidak berhasil diproses. Kamu bisa mencoba lagi."}
            </Text>
          </Section>
          <TearLine />
          <Section>
            <Row left={<Text style={[T.body, { color: C.ink2 }]}>{methodName}</Text>} right={<Text style={[T.num, { fontSize: 20 }]}>{formatRupiah(order.total)}</Text>} />
          </Section>
        </Ticket>
        <ErrorText>{error}</ErrorText>
        {exhausted ? (
          <Button title="Kembali ke pesanan" onPress={leave} />
        ) : (
          <View style={{ gap: 8 }}>
            <Button title={busy ? "Memproses..." : "Coba bayar lagi"} loading={busy} disabled={!method} onPress={() => pay(method)} />
            <Button title="Ganti metode" variant="secondary" disabled={busy} onPress={changeMethod} />
          </View>
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <Ticket>
        <Section style={{ gap: 2 }}>
          <Text style={[T.num, { fontSize: 20 }]}>{order.code}</Text>
          <Text style={T.sub}>{order.restaurant?.name}</Text>
        </Section>
        <TearLine />
        <Section>
          <TotalRow amount={order.total} />
        </Section>
      </Ticket>
      {methods.length === 0 ? (
        <Text style={[T.body, { color: C.ink2 }]}>Restoran ini belum menerima pembayaran online. Bayar di kasir.</Text>
      ) : exhausted ? (
        <Text style={[T.body, { color: C.errTx }]}>Batas {MAX_PAYMENT_ATTEMPTS} kali percobaan habis. Pesanan dibatalkan otomatis.</Text>
      ) : (
        <>
          <MethodList methods={methods} value={method} onChange={setMethod} />
          <Text style={T.small}>
            Percobaan {Math.min(attempts + 1, MAX_PAYMENT_ATTEMPTS)} dari {MAX_PAYMENT_ATTEMPTS}
          </Text>
          <ErrorText>{error}</ErrorText>
          <Button title={busy ? "Memproses..." : "Bayar sekarang"} variant="dark" loading={busy} disabled={!method} onPress={() => pay(method)} />
        </>
      )}
      <SandboxNote />
    </Screen>
  );
}
