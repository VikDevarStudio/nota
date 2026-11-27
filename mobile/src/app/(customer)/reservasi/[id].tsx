import { useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Text, View } from "react-native";
import { Button, ErrorText, Loading } from "@/components/nota/ui";
import {
  depositDeadline,
  isPaid,
  methodLabel,
  must,
  payMethods,
  RESERVATION_SELECT,
  reservationLine,
  useLive,
  type PayMethod,
  type PayStatus,
  type Reservation,
} from "@/features/customer/data";
import { openPayment, usePoll } from "@/features/customer/pay";
import { confirm, MethodList, PaidStamp, ReservationMark, Row, SandboxNote, Screen, Section, TearLine, TextButton, Ticket, TotalRow, VerifyCard } from "@/features/customer/ui";
import { api } from "@/lib/api";
import { formatJam } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { C, F, R, T } from "@/theme";

/** Deposit payment: pick a method → Midtrans in an in-app browser → verify (same flow as the web). */
function DepositPay({ reservationId, amount, methods, onPaid }: { reservationId: string; amount: number; methods: PayMethod[]; onPaid: () => void }) {
  const [verifying, setVerifying] = useState(false);
  const [method, setMethod] = useState<PayMethod | null>(methods[0] ?? null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const check = useCallback(async () => {
    const res = await api<{ status: PayStatus | null }>("checkDeposit", { reservationId });
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    setError(null);
    if (res.status === "lunas") {
      setVerifying(false);
      onPaid();
      return true;
    }
    if (res.status === "gagal" || res.status === "kedaluwarsa") {
      setError(res.status === "gagal" ? "Pembayaran gagal. Coba lagi." : "Tagihan kedaluwarsa. Coba bayar lagi.");
      setVerifying(false);
      return true;
    }
    return false;
  }, [reservationId, onPaid]);

  const [timedOut, setTimedOut] = usePoll(verifying, check);

  async function pay() {
    if (!method || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    const res = await api<{ redirectUrl: string | null }>("payDeposit", { reservationId, method });
    busyRef.current = false;
    setBusy(false);
    if (!res.ok) return setError(res.error);
    if (!res.redirectUrl) return setError("Halaman pembayaran belum tersedia. Coba lagi.");
    setVerifying(true);
    await openPayment(res.redirectUrl);
    await check();
  }

  if (methods.length === 0) return <Text style={[T.body, { color: C.ink2 }]}>Restoran ini belum menerima pembayaran online. Hubungi restoran.</Text>;

  if (verifying)
    return (
      <>
        <VerifyCard methodName={methodLabel(method)} total={amount} />
        {timedOut && <Text style={T.small}>Belum ada konfirmasi. Tekan "Saya sudah bayar, cek status" untuk memeriksa lagi.</Text>}
        <ErrorText>{error}</ErrorText>
        <Button
          title="Saya sudah bayar, cek status"
          onPress={() => {
            setTimedOut(false);
            void check();
          }}
        />
        <TextButton title="Ganti metode" onPress={() => (setError(null), setVerifying(false))} />
        <SandboxNote />
      </>
    );

  return (
    <>
      <MethodList methods={methods} value={method} onChange={setMethod} />
      <ErrorText>{error}</ErrorText>
      <Button title={busy ? "Memproses..." : "Bayar deposit"} variant="dark" loading={busy} disabled={!method} onPress={pay} />
      <SandboxNote />
    </>
  );
}

export default function ReservasiDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const { data, error, reload } = useLive(
    `reservation-${id}`,
    async () => {
      const r = must(await supabase.from("reservations").select(RESERVATION_SELECT).eq("id", id).maybeSingle()) as Reservation | null;
      if (!r) return null;
      const active = r.status === "menunggu" || r.status === "dikonfirmasi";
      return { r, methods: active && !isPaid(r) ? await payMethods(r.restaurant_id) : [] };
    },
    [
      { table: "reservations", filter: `id=eq.${id}` },
      { table: "payments", filter: `reservation_id=eq.${id}` },
    ],
  );
  if (data === undefined) return error ? <Screen><ErrorText>{error}</ErrorText></Screen> : <Loading />;
  if (!data) return <Screen><Text style={T.body}>Reservasi tidak ditemukan.</Text></Screen>;

  const { r, methods } = data;
  const paid = isPaid(r);
  const active = r.status === "menunggu" || r.status === "dikonfirmasi";
  const paidPayment = r.payments.find((p) => p.status === "lunas");

  function cancel() {
    confirm(`Batalkan reservasi ${r.code}?`, "Reservasi yang sudah dibatalkan tidak bisa dikembalikan.", "Ya, batalkan", async () => {
      setCancelling(true);
      setCancelError(null);
      const res = await api("cancelMyReservation", { reservationId: r.id });
      setCancelling(false);
      if (!res.ok) setCancelError(res.error ?? "Reservasi tidak bisa dibatalkan.");
      reload();
    });
  }

  return (
    <Screen onRefresh={reload}>
      <Ticket>
        <Section style={{ gap: 12 }}>
          <Row
            left={
              r.table ? (
                <View style={{ backgroundColor: C.ink, borderRadius: R.badge, paddingHorizontal: 12, paddingVertical: 6 }}>
                  <Text style={[T.num, { color: C.white, fontSize: 18 }]}>Meja {r.table.number}</Text>
                </View>
              ) : (
                <View />
              )
            }
            right={<ReservationMark status={r.status} />}
          />
          <View style={{ gap: 2 }}>
            <Text style={[T.num, { fontSize: 20 }]}>{r.code}</Text>
            <Text style={T.sub}>{r.restaurant?.name}</Text>
            <Text style={T.small}>{reservationLine(r)}</Text>
            {r.note && <Text style={T.small}>Catatan: {r.note}</Text>}
          </View>
        </Section>
        <TearLine />
        <Section style={{ gap: 12 }}>
          <TotalRow label="Deposit" amount={r.deposit} />
          {paid ? (
            <View style={{ gap: 6 }}>
              <PaidStamp paid />
              <Text style={T.small}>
                Dibayar lewat {methodLabel(paidPayment?.method)}
                {paidPayment?.paid_at ? ` · ${formatJam(paidPayment.paid_at)}` : ""}. Dipotong dari tagihan di restoran.
              </Text>
            </View>
          ) : (
            active && (
              <View style={{ gap: 6 }}>
                <PaidStamp paid={false} />
                <Text style={T.small}>
                  Bayar sebelum <Text style={{ fontFamily: F.sansSemi, color: C.ink }}>{formatJam(depositDeadline(r.created_at))}</Text>, lewat dari itu reservasi batal otomatis.
                </Text>
              </View>
            )
          )}
        </Section>
      </Ticket>
      {active && !paid && <DepositPay reservationId={r.id} amount={r.deposit} methods={methods} onPaid={reload} />}
      <ErrorText>{cancelError}</ErrorText>
      {active && !paid && <Button title={cancelling ? "Membatalkan..." : "Batalkan reservasi"} variant="destructive" loading={cancelling} onPress={cancel} />}
    </Screen>
  );
}
