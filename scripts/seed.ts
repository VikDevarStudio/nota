/**
 * Seed demo data (prototype data: Warung Bu Tini, Kopi Senja, Sate Pak Dhe).
 *
 *   npm run seed            # create missing restaurants
 *   npm run seed -- --reset # delete the demo restaurants (incl. their orders) and recreate
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local.
 * SEED_OWNER_EMAIL (optional): your real email, becomes the owner of Warung Bu Tini so you can log in
 * to the Owner app via magic link. Other demo owners use @nota.test addresses (they never log in).
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local dulu.");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const reset = process.argv.includes("--reset");

type Item = { name: string; price: number; category: string; photo?: string; available?: boolean; description?: string };
type Seed = {
  owner: { email: string; name: string };
  restaurant: {
    name: string; slug: string; address: string; cuisine: string; photo_url: string; is_open: boolean;
    order_prefix: string; order_seq: number; reservation_seq: number;
    opening_hours: Record<string, { open: string; close: string }>;
  };
  categories: string[];
  items: Item[];
  tables: { number: number; capacity: number; active?: boolean; reservable?: boolean }[];
  payment: { qris: boolean; transfer: boolean; ewallet: boolean; bank_name?: string; bank_account?: string; bank_holder?: string; ewallet_number?: string };
};

const week = (days: string[], open: string, close: string) => Object.fromEntries(days.map((d) => [d, { open, close }]));
const range = (from: number, to: number, capacity: (n: number) => number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ number: from + i, capacity: capacity(from + i) }));

const seeds: Seed[] = [
  {
    owner: { email: process.env.SEED_OWNER_EMAIL || "tini@nota.test", name: "Tini Rahayu" },
    restaurant: {
      name: "Warung Bu Tini", slug: "warung-bu-tini", address: "Jl. Pasar Lama No. 14", cuisine: "Masakan Jawa",
      photo_url: "/photos/warung-bu-tini-cover.jpg", is_open: true, order_prefix: "A", order_seq: 411, reservation_seq: 218,
      opening_hours: week(["mon", "tue", "wed", "thu", "fri", "sat"], "08:00", "21:00"),
    },
    categories: ["Makanan", "Camilan", "Minuman", "Paket"],
    items: [
      { name: "Nasi Ayam Penyet", price: 28000, category: "Makanan", photo: "nasi-ayam-penyet", description: "Ayam goreng penyet, sambal bawang, lalapan, nasi putih." },
      { name: "Soto Ayam Lamongan", price: 24000, category: "Makanan", photo: "soto-ayam", description: "Kuah kuning, koya, telur, nasi terpisah." },
      { name: "Gurame Bakar", price: 65000, category: "Makanan", photo: "gurame-bakar", available: false, description: "Gurame bakar bumbu kecap, sambal dabu-dabu." },
      { name: "Tempe Mendoan", price: 12000, category: "Camilan", photo: "tempe-mendoan", description: "Lima potong, sambal kecap." },
      { name: "Es Teh Manis", price: 6000, category: "Minuman", photo: "es-teh-manis" },
    ],
    tables: [...range(1, 15, (n) => (n <= 4 ? 2 : n <= 12 ? 4 : 6))].map((t) => (t.number === 13 ? { ...t, active: false } : t)),
    payment: { qris: true, transfer: true, ewallet: true, bank_name: "BCA", bank_account: "1234567890", bank_holder: "Tini Rahayu", ewallet_number: "0812 3456 7890" },
  },
  {
    owner: { email: "kopisenja@nota.test", name: "Pemilik Kopi Senja" },
    restaurant: {
      name: "Kopi Senja", slug: "kopi-senja", address: "Jl. Senja Raya No. 8", cuisine: "Kafe · Kopi",
      photo_url: "/photos/kopi-senja-cover.jpg", is_open: true, order_prefix: "C", order_seq: 1319, reservation_seq: 0,
      opening_hours: week(["mon", "tue", "wed", "thu", "fri", "sat", "sun"], "10:00", "22:00"),
    },
    categories: ["Kopi", "Camilan"],
    items: [
      { name: "Gayo Caffe Latte", price: 32000, category: "Kopi", photo: "gayo-latte", description: "Espresso Gayo, susu segar." },
      { name: "Es Kopi Susu Gula Aren", price: 28000, category: "Kopi", photo: "es-kopi-susu-gula-aren" },
      { name: "Caramel Macchiato", price: 34000, category: "Kopi", photo: "gayo-latte", available: false },
      { name: "Tempe Mendoan", price: 12000, category: "Camilan", photo: "tempe-mendoan" },
    ],
    tables: range(1, 36, (n) => (n % 3 === 0 ? 4 : 2)),
    payment: { qris: true, transfer: false, ewallet: true, ewallet_number: "0813 2222 1010" },
  },
  {
    owner: { email: "satepakdhe@nota.test", name: "Pak Dhe" },
    restaurant: {
      name: "Sate Pak Dhe", slug: "sate-pak-dhe", address: "Jl. Kenanga No. 3", cuisine: "Sate · Madura",
      photo_url: "/photos/sate-cover.jpg", is_open: true, order_prefix: "S", order_seq: 92, reservation_seq: 0,
      opening_hours: week(["tue", "wed", "thu", "fri", "sat", "sun"], "16:00", "23:00"),
    },
    categories: ["Sate", "Minuman"],
    items: [
      { name: "Sate Ayam Madura", price: 30000, category: "Sate", photo: "sate-cover", description: "10 tusuk, bumbu kacang, lontong." },
      { name: "Sate Kambing", price: 45000, category: "Sate", description: "10 tusuk, kecap, acar." },
      { name: "Es Jeruk", price: 8000, category: "Minuman" },
    ],
    tables: range(1, 10, () => 4),
    payment: { qris: true, transfer: true, ewallet: false, bank_name: "BRI", bank_account: "0021 0100 9988 501", bank_holder: "Dhe Santoso" },
  },
];

async function ownerId(email: string, name: string): Promise<string> {
  const created = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { role: "owner", full_name: name } });
  let id = created.data.user?.id;
  if (!id) {
    for (let page = 1; !id; page++) {
      const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
      if (error) throw error;
      id = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase())?.id;
      if (data.users.length < 200) break;
    }
  }
  if (!id) throw new Error(`Gagal membuat atau menemukan user ${email}: ${created.error?.message}`);
  // Existing accounts (e.g. you logged in as customer before) become owner.
  const { error } = await db.from("profiles").update({ role: "owner", full_name: name }).eq("id", id);
  if (error) throw error;
  return id;
}

async function must<T>(p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as NonNullable<T>;
}

for (const s of seeds) {
  const { data: existing, error: findError } = await db.from("restaurants").select("id").eq("slug", s.restaurant.slug).maybeSingle();
  if (findError) throw new Error(findError.message);
  if (existing && !reset) {
    console.log(`• ${s.restaurant.name}: sudah ada, dilewati (pakai --reset untuk membuat ulang)`);
    continue;
  }
  if (existing) {
    await must(db.from("orders").delete().eq("restaurant_id", existing.id));
    await must(db.from("reservations").delete().eq("restaurant_id", existing.id));
    await must(db.from("restaurants").delete().eq("id", existing.id));
  }

  const owner = await ownerId(s.owner.email, s.owner.name);
  // An owner has at most one restaurant: free the slot if this owner already has another one.
  await must(db.from("restaurants").delete().eq("owner_id", owner));

  const restaurant = await must(
    db.from("restaurants").insert({ ...s.restaurant, owner_id: owner, setup_step: 3 }).select("id").single(),
  );
  const cats = await must(
    db.from("categories").insert(s.categories.map((name, sort) => ({ restaurant_id: restaurant.id, name, sort }))).select("id, name"),
  );
  const catId = new Map(cats.map((c) => [c.name, c.id]));
  await must(
    db.from("menu_items").insert(
      s.items.map((it, sort) => ({
        restaurant_id: restaurant.id,
        category_id: catId.get(it.category) ?? null,
        name: it.name,
        description: it.description ?? null,
        price: it.price,
        photo_url: it.photo ? `/photos/${it.photo}.jpg` : null,
        is_available: it.available ?? true,
        sort,
      })),
    ),
  );
  await must(db.from("tables").insert(s.tables.map((t) => ({ restaurant_id: restaurant.id, reservable: true, active: true, ...t }))));
  await must(db.from("payment_settings").insert({ restaurant_id: restaurant.id, online_enabled: true, ...s.payment }));
  console.log(`✓ ${s.restaurant.name}: ${s.items.length} menu, ${s.tables.length} meja, pemilik ${s.owner.email}`);
}
console.log("Seed selesai.");
