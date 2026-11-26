import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, ErrorText, Field, Loading } from "@/components/nota/ui";
import { api } from "@/lib/api";
import { List, Ok, OwnerPage, Sep, SwitchRow } from "@/features/owner/ui";
import { T } from "@/theme";

type Settings = {
  online_enabled: boolean;
  qris: boolean;
  transfer: boolean;
  ewallet: boolean;
  bank_name: string | null;
  bank_account: string | null;
  bank_holder: string | null;
  ewallet_number: string | null;
};
const DEFAULTS: Settings = { online_enabled: true, qris: true, transfer: false, ewallet: false, bank_name: null, bank_account: null, bank_holder: null, ewallet_number: null };
const METHODS = [
  ["qris", "QRIS", "Aktif: pelanggan bisa membayar dengan QRIS"],
  ["transfer", "Transfer bank", "Aktif: pelanggan bisa membayar dengan transfer bank"],
  ["ewallet", "E-wallet", "Aktif: pelanggan bisa membayar dengan e-wallet"],
] as const;
const OFF = "Nonaktif: pelanggan tidak melihat metode ini";
const orNull = (v: string | null) => (v && v.trim() ? v.trim() : null);

/** FR-12: bank / e-wallet columns aren't readable with the owner's JWT, so this screen uses the server bridge. */
export default function Pembayaran() {
  const [s, setS] = useState<Settings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ payment: Settings | null }>("getPaymentSettings", {}).then((r) => (r.ok ? setS(r.payment ?? DEFAULTS) : setLoadError(r.error)));
  }, []);

  if (!s)
    return loadError ? (
      <OwnerPage header>
        <ErrorText>{loadError}</ErrorText>
      </OwnerPage>
    ) : (
      <Loading />
    );
  const cur = s;

  const patch = (p: Partial<Settings>) => {
    setSaved(false);
    setS({ ...cur, ...p });
  };
  async function save() {
    setError(null);
    setSaved(false);
    if (cur.online_enabled && !cur.qris && !cur.transfer && !cur.ewallet) return setError("Aktifkan minimal satu metode, atau matikan pembayaran online.");
    setBusy(true);
    const r = await api("savePaymentSettings", {
      ...cur,
      bank_name: orNull(cur.bank_name),
      bank_account: orNull(cur.bank_account),
      bank_holder: orNull(cur.bank_holder),
      ewallet_number: orNull(cur.ewallet_number),
    });
    setBusy(false);
    if (r.ok) setSaved(true);
    else setError(r.error ?? "Gagal menyimpan. Coba lagi.");
  }

  return (
    <OwnerPage header>
      <List>
        <SwitchRow
          label="Pembayaran online"
          helper={cur.online_enabled ? "Aktif: pelanggan bisa membayar lewat aplikasi" : "Nonaktif: pelanggan tidak bisa membayar online"}
          value={cur.online_enabled}
          onChange={(v) => patch({ online_enabled: v })}
        />
        {METHODS.map(([key, label, on]) => (
          <View key={key}>
            <Sep />
            <SwitchRow label={label} helper={cur[key] ? on : OFF} value={cur[key]} disabled={!cur.online_enabled} onChange={(v) => patch({ [key]: v })} />
          </View>
        ))}
      </List>
      <Card style={{ gap: 16 }}>
        <View style={{ gap: 4 }}>
          <Text accessibilityRole="header" style={T.sub}>
            Info rekening restoran
          </Text>
          <Text style={T.small}>Hanya informasi profil. Pembayaran pelanggan diproses lewat Midtrans (QRIS, virtual account bank, GoPay/ShopeePay).</Text>
        </View>
        <Field label="Nama bank" value={cur.bank_name ?? ""} maxLength={40} onChangeText={(t) => patch({ bank_name: t })} />
        <Field label="Nomor rekening" value={cur.bank_account ?? ""} maxLength={40} keyboardType="number-pad" onChangeText={(t) => patch({ bank_account: t })} />
        <Field label="Atas nama" value={cur.bank_holder ?? ""} maxLength={80} onChangeText={(t) => patch({ bank_holder: t })} />
        <Field label="Nomor e-wallet" value={cur.ewallet_number ?? ""} maxLength={30} keyboardType="phone-pad" onChangeText={(t) => patch({ ewallet_number: t })} />
      </Card>
      <ErrorText>{error}</ErrorText>
      <Ok>{saved ? "Pengaturan pembayaran tersimpan." : null}</Ok>
      <Button title={busy ? "Menyimpan…" : "Simpan"} loading={busy} onPress={save} />
    </OwnerPage>
  );
}
