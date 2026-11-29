import { useState } from "react";
import { Alert, Pressable, Switch, Text, View } from "react-native";
import { Button, Card, ErrorText, Field, Stamp } from "@/components/nota/ui";
import { formatRupiah } from "@/lib/format";
import { useSession } from "@/lib/session";
import { C, F, R, T } from "@/theme";
import * as A from "./actions";
import type { Category, DiningTable, MenuItem, Restaurant } from "./data";
import { PhotoPicker, Thumb } from "./photo";
import { Chip, Icon, List, Sep, Stepper, SwitchRow, TableBadge } from "./ui";

const DAYS = [
  ["mon", "Sen"],
  ["tue", "Sel"],
  ["wed", "Rab"],
  ["thu", "Kam"],
  ["fri", "Jum"],
  ["sat", "Sab"],
  ["sun", "Min"],
] as const;
const DEFAULT_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat"];
const dot = (t?: string) => t?.slice(0, 5).replace(":", ".");

/** FR-01 / setup step 1: create or edit the restaurant profile. */
export function RestaurantForm({ restaurant, submitLabel, onDone }: { restaurant: Restaurant | null; submitLabel: string; onDone: () => void }) {
  const { session } = useSession();
  const hours = restaurant?.opening_hours ?? {};
  const first = Object.values(hours)[0];
  const [name, setName] = useState(restaurant?.name ?? "");
  const [address, setAddress] = useState(restaurant?.address ?? "");
  const [cuisine, setCuisine] = useState(restaurant?.cuisine ?? "");
  const [days, setDays] = useState<string[]>(Object.keys(hours).length ? Object.keys(hours) : DEFAULT_DAYS);
  const [open, setOpen] = useState(dot(first?.open) ?? "08.00");
  const [close, setClose] = useState(dot(first?.close) ?? "21.00");
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setError(null);
    const r = await A.saveRestaurant(session!.user.id, restaurant, { name, address, cuisine, open, close, days, photo });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onDone();
  }

  const toggle = (d: string) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  return (
    <View style={{ gap: 16 }}>
      <Field required label="Nama restoran" value={name} onChangeText={setName} maxLength={80} autoComplete="organization" />
      <Field label="Alamat" value={address} onChangeText={setAddress} maxLength={160} autoComplete="street-address" />
      <Field label="Jenis masakan" value={cuisine} onChangeText={setCuisine} maxLength={60} placeholder="Contoh: Masakan Padang" />
      <PhotoPicker label="Foto sampul (opsional)" emptyLabel="+ Tambah foto sampul" url={restaurant?.photo_url} picked={photo} onPick={setPhoto} />
      <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="Hari buka">
        <Text style={[T.small, { fontFamily: F.sansMedium }]}>Hari buka</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {DAYS.map(([key, label]) => (
            <Chip key={key} label={label} selected={days.includes(key)} onPress={() => toggle(key)} />
          ))}
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Field label="Jam buka" value={open} onChangeText={setOpen} placeholder="08.00" keyboardType="numbers-and-punctuation" maxLength={5} />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Jam tutup" value={close} onChangeText={setClose} placeholder="21.00" keyboardType="numbers-and-punctuation" maxLength={5} />
        </View>
      </View>
      <ErrorText>{error}</ErrorText>
      <Button title={busy ? "Menyimpan…" : submitLabel} loading={busy} disabled={days.length === 0 || !name.trim()} onPress={save} />
    </View>
  );
}

/** FR-04: "Restoran buka" switch (optimistic). */
export function OpenToggle({ restaurant, onChanged }: { restaurant: Restaurant; onChanged: () => void }) {
  const [value, setValue] = useState(restaurant.is_open);
  const [error, setError] = useState<string | null>(null);
  async function set(v: boolean) {
    setValue(v);
    setError(null);
    const r = await A.setRestaurantOpen(restaurant.id, v);
    if (!r.ok) {
      setValue(!v);
      setError(r.error);
    } else onChanged();
  }
  return (
    <View style={{ gap: 6 }}>
      <List>
        <SwitchRow label="Restoran buka" helper={value ? "Pelanggan bisa memesan sekarang." : "Tutup: pelanggan tidak bisa memesan."} value={value} onChange={set} />
      </List>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

function CategoryPicker({ categories, value, onChange }: { categories: Category[]; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={[T.small, { fontFamily: F.sansMedium }]}>Kategori</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        <Chip label="Tanpa kategori" selected={value === null} onPress={() => onChange(null)} />
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} selected={value === c.id} onPress={() => onChange(c.id)} />
        ))}
      </View>
    </View>
  );
}

export function PriceField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <Field
      required
      label="Harga"
      value={value}
      onChangeText={(t) => onChange(t.replace(/\D/g, "").slice(0, 8))}
      keyboardType="number-pad"
      placeholder="0"
      helper={value ? formatRupiah(Number(value)) : undefined}
      style={{ fontFamily: F.mono }}
    />
  );
}

/** FR-02 / FR-04: add or edit a menu item. `quick` = setup step 2 (no description/availability, resets after add). */
export function ItemForm({
  restaurant,
  item,
  categories,
  quick,
  onSaved,
}: {
  restaurant: Pick<Restaurant, "id" | "setup_step">;
  item?: MenuItem;
  categories: Category[];
  quick?: boolean;
  onSaved: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [desc, setDesc] = useState(item?.description ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(item?.category_id ?? null);
  const [available, setAvailable] = useState(item?.is_available ?? true);
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [createdId, setCreatedId] = useState<string | undefined>(); // row inserted before a failed photo upload

  async function save() {
    setBusy(true);
    setError(null);
    const r = await A.saveMenuItem(restaurant, { id: item?.id ?? createdId, name, description: desc, price, category_id: categoryId, is_available: available, photo });
    setBusy(false);
    if (!r.ok) {
      if (r.id) setCreatedId(r.id);
      return setError(r.error);
    }
    if (quick) {
      setCreatedId(undefined);
      setName("");
      setPrice("");
      setPhoto(null);
    }
    onSaved();
  }

  return (
    <View style={{ gap: 16 }}>
      {!quick && <PhotoPicker emptyLabel="+ Tambah foto menu" url={item?.photo_url} picked={photo} onPick={setPhoto} />}
      <Field required label="Nama menu" value={name} onChangeText={setName} maxLength={80} placeholder={quick ? "Contoh: Nasi goreng" : undefined} />
      <PriceField value={price} onChange={setPrice} />
      {!quick && (
        <Field label="Deskripsi (opsional)" value={desc} onChangeText={setDesc} maxLength={200} multiline helper={`${desc.length}/200`} style={{ minHeight: 88, textAlignVertical: "top" }} />
      )}
      <CategoryPicker categories={categories} value={categoryId} onChange={setCategoryId} />
      {quick && <PhotoPicker label="Foto (opsional)" emptyLabel="+ Tambah foto menu" picked={photo} onPick={setPhoto} />}
      {!quick && (
        <List>
          <SwitchRow label="Tersedia" helper={available ? "Pelanggan bisa memesan menu ini." : "Ditandai HABIS di menu pelanggan."} value={available} onChange={setAvailable} />
        </List>
      )}
      <ErrorText>{error}</ErrorText>
      <Button title={busy ? "Menyimpan…" : quick ? "Tambah menu" : "Simpan"} variant={quick ? "dark" : "primary"} loading={busy} disabled={!name.trim() || !price} onPress={save} />
    </View>
  );
}

/** Owner menu row: thumb, name, price (mono), HABIS stamp, availability switch. Tapping opens the editor. */
export function MenuRow({ item, onOpen }: { item: MenuItem; onOpen: () => void }) {
  const [available, setAvailable] = useState(item.is_available);
  const [error, setError] = useState<string | null>(null);
  async function set(v: boolean) {
    setAvailable(v);
    setError(null);
    const r = await A.setMenuItemAvailable(item.id, v);
    if (!r.ok) {
      setAvailable(!v);
      setError(r.error);
    }
  }
  const tone = available ? C.ink : C.ink3;
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: C.white }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Ubah ${item.name}`}
          onPress={onOpen}
          style={({ pressed }) => ({ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, opacity: pressed ? 0.8 : 1 })}
        >
          <Thumb url={item.photo_url} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[T.body, { fontFamily: F.sansMedium, color: tone }]} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={[T.num, { color: tone }]}>{formatRupiah(item.price)}</Text>
              {!available && <Stamp>Habis</Stamp>}
            </View>
          </View>
        </Pressable>
        <SwitchInline label={`Tersedia: ${item.name}`} value={available} onChange={set} />
      </View>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

function SwitchInline({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: C.cobalt, false: C.lineUi }} thumbColor={C.white} />;
}

export function CategoryAdd({ restaurantId, onAdded }: { restaurantId: string; onAdded: () => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function add() {
    setBusy(true);
    setError(null);
    const r = await A.addCategory(restaurantId, name);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setName("");
    onAdded();
  }
  return (
    <View style={{ gap: 8 }}>
      <Field required label="Nama kategori" value={name} onChangeText={setName} maxLength={40} placeholder="Contoh: Minuman" onSubmitEditing={add} returnKeyType="done" />
      <ErrorText>{error}</ErrorText>
      <Button title={busy ? "Menambah…" : "Tambah kategori"} variant="secondary" loading={busy} disabled={!name.trim()} onPress={add} />
    </View>
  );
}

function CategoryRow({ category, count, onChanged }: { category: Category; count: number; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const r = await A.renameCategory(category.id, name);
    setBusy(false);
    if (!r.ok) return setError(r.error);
    setEditing(false);
    setError(null);
    onChanged();
  }
  function remove() {
    Alert.alert("Hapus kategori?", "Menu di dalamnya jadi tanpa kategori.", [
      { text: "Kembali", style: "cancel" },
      {
        text: "Hapus kategori",
        style: "destructive",
        onPress: async () => {
          const r = await A.deleteCategory(category.id);
          if (!r.ok) setError(r.error);
          else onChanged();
        },
      },
    ]);
  }

  if (editing)
    return (
      <View style={{ padding: 16, gap: 8, backgroundColor: C.white }}>
        <Field required label="Nama kategori" value={name} onChangeText={setName} maxLength={40} autoFocus />
        <ErrorText>{error}</ErrorText>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button
            title="Batal"
            variant="ghost"
            style={{ flex: 1 }}
            onPress={() => {
              setEditing(false);
              setName(category.name);
              setError(null);
            }}
          />
          <Button title="Simpan" loading={busy} disabled={!name.trim()} style={{ flex: 1 }} onPress={save} />
        </View>
      </View>
    );
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 8, backgroundColor: C.white }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 56 }}>
        <View style={{ flex: 1 }}>
          <Text style={[T.body, { fontFamily: F.sansMedium }]} numberOfLines={1}>
            {category.name}
          </Text>
          <Text style={T.small}>{count} menu</Text>
        </View>
        <IconBtn label={`Ubah nama ${category.name}`} ios="pencil" md="edit" onPress={() => setEditing(true)} />
        <IconBtn label={`Hapus ${category.name}`} ios="trash" md="delete" onPress={remove} />
      </View>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

export function CategoryManager({ categories, items, onChanged }: { categories: Category[]; items: MenuItem[]; onChanged: () => void }) {
  if (categories.length === 0)
    return (
      <Card>
        <Text style={[T.body, { color: C.ink2 }]}>Belum ada kategori. Tambahkan di bawah.</Text>
      </Card>
    );
  return (
    <List>
      {categories.map((c, i) => (
        <View key={c.id}>
          {i > 0 && <Sep />}
          <CategoryRow category={c} count={items.filter((x) => x.category_id === c.id).length} onChanged={onChanged} />
        </View>
      ))}
    </List>
  );
}

export function IconBtn({ label, ios, md, onPress }: { label: string; ios: string; md: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: R.pill, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? C.sheet : "transparent" })}
    >
      <Icon ios={ios as never} md={md} size={22} color={C.ink} />
    </Pressable>
  );
}

/** FR-03: add a table. Render with key={nextNumber} so the number default refreshes after each add. */
export function TableAddForm({ restaurant, nextNumber, onAdded }: { restaurant: Pick<Restaurant, "id" | "setup_step">; nextNumber: number; onAdded: () => void }) {
  const [number, setNumber] = useState(String(nextNumber));
  const [capacity, setCapacity] = useState(4);
  const [reservable, setReservable] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function add() {
    setBusy(true);
    setError(null);
    const r = await A.addTable(restaurant, { number, capacity, reservable });
    setBusy(false);
    if (!r.ok) return setError(r.error);
    onAdded();
  }
  return (
    <View style={{ gap: 16 }}>
      <Field required label="Nomor meja" value={number} onChangeText={(t) => setNumber(t.replace(/\D/g, "").slice(0, 3))} keyboardType="number-pad" style={{ fontFamily: F.mono }} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <Text style={[T.small, { fontFamily: F.sansMedium }]}>Kapasitas (orang)</Text>
        <Stepper label="Kapasitas" value={capacity} onChange={setCapacity} min={1} max={50} />
      </View>
      <List>
        <SwitchRow label="Bisa direservasi" helper="Pelanggan bisa memesan meja ini di muka." value={reservable} onChange={setReservable} />
      </List>
      <ErrorText>{error}</ErrorText>
      <Button title={busy ? "Menambah…" : "Tambah meja"} variant="dark" loading={busy} disabled={!/^\d+$/.test(number.trim())} onPress={add} />
    </View>
  );
}

/** One table: badge, capacity stepper, Aktif / Bisa direservasi switches, delete. */
export function TableRow({ table, onChanged }: { table: DiningTable; onChanged: () => void }) {
  const [t, setT] = useState(table);
  const [error, setError] = useState<string | null>(null);
  async function patch(p: Partial<Pick<DiningTable, "active" | "reservable" | "capacity">>) {
    const prev = t;
    setT({ ...t, ...p });
    setError(null);
    const r = await A.updateTable(t.id, p);
    if (!r.ok) {
      setT(prev);
      setError(r.error);
    }
  }
  function remove() {
    Alert.alert(`Hapus meja ${t.number}?`, "Meja ini dan kode QR-nya akan dihapus.", [
      { text: "Kembali", style: "cancel" },
      {
        text: "Hapus meja",
        style: "destructive",
        onPress: async () => {
          const r = await A.deleteTable(t.id);
          if (!r.ok) setError(r.error);
          else onChanged();
        },
      },
    ]);
  }
  return (
    <Card style={{ padding: 0, overflow: "hidden" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16 }}>
        <TableBadge number={t.number} />
        <View style={{ flex: 1 }}>
          <Text style={[T.body, { fontFamily: F.sansSemi }]}>Kapasitas {t.capacity} orang</Text>
          {!t.active && <Text style={T.small}>Tidak tersedia</Text>}
        </View>
        <IconBtn label={`Hapus meja ${t.number}`} ios="trash" md="delete" onPress={remove} />
      </View>
      <Sep />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 4, backgroundColor: C.white }}>
        <Text style={T.body}>Kapasitas</Text>
        <Stepper label="Kapasitas" value={t.capacity} onChange={(v) => patch({ capacity: v })} min={1} max={50} />
      </View>
      <Sep />
      <SwitchRow label="Aktif" value={t.active} onChange={(v) => patch({ active: v })} />
      <Sep />
      <SwitchRow label="Bisa direservasi" value={t.reservable} onChange={(v) => patch({ reservable: v })} />
      {error && (
        <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <ErrorText>{error}</ErrorText>
        </View>
      )}
    </Card>
  );
}
