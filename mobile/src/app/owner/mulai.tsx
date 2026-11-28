import { useState } from "react";
import { Text, View } from "react-native";
import { Brand } from "@/components/nota/brand";
import { Button, Card, ErrorText } from "@/components/nota/ui";
import { useRestaurant } from "@/features/owner/restaurant";
import { SubscriptionPay } from "@/features/owner/subscription-pay";
import { OwnerPage } from "@/features/owner/ui";
import { api } from "@/lib/api";
import { C, T } from "@/theme";

const PERKS = ["Pesan dari meja dan bawa pulang", "Reservasi dengan deposit", "Bayar online QRIS, VA, e-wallet", "Ringkasan omzet dan menu terlaris"];

/** Mirrors web /owner/mulai. Shown by the owner layout until a trial or payment starts; reloading the restaurant flips the guard to the tabs. */
export default function Mulai() {
  const { reload } = useRestaurant();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function trial() {
    setBusy(true);
    setError(null);
    const r = await api("startTrial", {});
    if (r.ok) await reload();
    else setError(r.error);
    setBusy(false);
  }

  return (
    <OwnerPage>
      <Brand />
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={T.title}>
          Satu langkah lagi
        </Text>
        <Text style={[T.body, { color: C.ink2 }]}>Pilih cara mulai agar restoranmu bisa menerima pesanan.</Text>
      </View>
      <Card style={{ gap: 12 }}>
        <Text style={T.sub}>Nota untuk restoran</Text>
        <Text>
          <Text style={[T.num, { fontSize: 20 }]}>Rp 249.000</Text>
          <Text style={T.small}> / outlet / 30 hari</Text>
        </Text>
        <View style={{ gap: 4 }}>
          {PERKS.map((p) => (
            <Text key={p} style={T.small}>
              • {p}
            </Text>
          ))}
        </View>
        <Text style={T.small}>Pelanggan tidak dikenai biaya apa pun. Tidak ada perpanjangan otomatis.</Text>
      </Card>
      <Card style={{ gap: 12 }}>
        <Text style={T.sub}>Coba gratis 7 hari</Text>
        <Text style={T.small}>
          Mulai sekarang tanpa bayar. Setelah 7 hari, bayar Rp 249.000 untuk 30 hari berikutnya agar restoran tetap menerima pesanan. Masa coba hanya bisa dipakai sekali.
        </Text>
        <ErrorText>{error}</ErrorText>
        <Button title={busy ? "Memulai…" : "Mulai coba gratis 7 hari"} variant="dark" loading={busy} onPress={trial} />
      </Card>
      <Card style={{ gap: 12 }}>
        <Text style={T.sub}>Langsung berlangganan</Text>
        <SubscriptionPay onChecked={(st) => st === "lunas" && reload()} />
      </Card>
      <Text style={T.caption}>Mode uji: pembayaran berjalan di Midtrans sandbox, tidak ada uang sungguhan yang ditarik.</Text>
    </OwnerPage>
  );
}
