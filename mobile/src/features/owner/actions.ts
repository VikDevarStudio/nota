import { supabase } from "@/lib/supabase";
import { bumpSetup, dbError, type Restaurant } from "./data";
import { uploadPhoto } from "./photo";

/** Owner writes straight to Supabase with the owner's JWT (RLS + column grants), mirroring app/owner/actions.ts. */
/** On failure `id` is set when a row was already created (retry must update it, not insert again). */
export type Result = { ok: true; id?: string } | { ok: false; error: string; id?: string };
const fail = (error: string): Result => ({ ok: false, error });

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const TIME = /^([01]\d|2[0-3])[:.][0-5]\d$/;

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "restoran";

async function withPhoto(restaurantId: string, uri: string | null, table: "restaurants" | "menu_items", id: string): Promise<Result | null> {
  if (!uri) return null;
  try {
    const url = await uploadPhoto(restaurantId, uri);
    const { error } = await supabase.from(table).update({ photo_url: url }).eq("id", id);
    return error ? fail(dbError(error.message)) : null;
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Foto gagal diunggah.");
  }
}

export async function saveRestaurant(
  ownerId: string,
  current: Restaurant | null,
  f: { name: string; address: string; cuisine: string; open: string; close: string; days: string[]; photo: string | null },
): Promise<Result> {
  const name = f.name.trim();
  if (name.length < 2) return fail("Nama restoran minimal 2 huruf");
  if (name.length > 80 || f.address.trim().length > 160 || f.cuisine.trim().length > 60) return fail("Data terlalu panjang");
  if (!TIME.test(f.open) || !TIME.test(f.close)) return fail("Format jam HH.MM");
  const days = DAY_KEYS.filter((d) => f.days.includes(d));
  if (days.length === 0) return fail("Pilih minimal satu hari buka.");
  const open = f.open.replace(".", ":");
  const close = f.close.replace(".", ":");
  const fields = {
    name,
    address: f.address.trim() || null,
    cuisine: f.cuisine.trim() || null,
    opening_hours: Object.fromEntries(days.map((d) => [d, { open, close }])),
  };

  let id = current?.id;
  if (!id) {
    // A previous attempt may have inserted the row and then failed on the photo; owner_id is unique, so update that one.
    const { data, error } = await supabase.from("restaurants").select("id").eq("owner_id", ownerId).maybeSingle();
    if (error) return fail("Koneksi bermasalah. Coba lagi.");
    id = (data?.id as string | undefined) ?? undefined;
  }
  if (id) {
    const { error } = await supabase.from("restaurants").update(fields).eq("id", id);
    if (error) return fail(dbError(error.message));
  } else {
    const base = slugify(name);
    for (let attempt = 0; attempt < 3 && !id; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
      const prefix = (name.match(/[a-z]/i)?.[0] ?? "A").toUpperCase();
      // Insert grant covers only these columns (migration 12).
      const { data, error } = await supabase
        .from("restaurants")
        .insert({ ...fields, owner_id: ownerId, slug, order_prefix: prefix, setup_step: 1 })
        .select("id")
        .single();
      if (data) id = data.id as string;
      else if (error && !/duplicate key|unique/i.test(error.message)) return fail(dbError(error.message));
    }
    if (!id) return fail("Nama restoran sudah dipakai. Coba nama lain.");
    await supabase.from("payment_settings").insert({ restaurant_id: id });
  }
  const photoErr = await withPhoto(id, f.photo, "restaurants", id);
  if (photoErr) return photoErr;
  const stepErr = current ? await bumpSetup(current, 1) : null;
  return stepErr ? fail(stepErr) : { ok: true, id };
}

export async function setRestaurantOpen(id: string, isOpen: boolean): Promise<Result> {
  const { error } = await supabase.from("restaurants").update({ is_open: isOpen }).eq("id", id);
  return error ? fail(dbError(error.message)) : { ok: true };
}

const categoryName = (raw: string): string | Result => {
  const n = raw.trim();
  if (!n) return fail("Nama kategori wajib diisi");
  if (n.length > 40) return fail("Nama kategori maksimal 40 huruf");
  return n;
};

export async function addCategory(restaurantId: string, raw: string): Promise<Result> {
  const name = categoryName(raw);
  if (typeof name !== "string") return name;
  const { count } = await supabase.from("categories").select("id", { count: "exact", head: true }).eq("restaurant_id", restaurantId);
  const { data, error } = await supabase.from("categories").insert({ restaurant_id: restaurantId, name, sort: count ?? 0 }).select("id").single();
  return error ? fail(dbError(error.message)) : { ok: true, id: data.id as string };
}

export async function renameCategory(id: string, raw: string): Promise<Result> {
  const name = categoryName(raw);
  if (typeof name !== "string") return name;
  const { error } = await supabase.from("categories").update({ name }).eq("id", id);
  return error ? fail(dbError(error.message)) : { ok: true };
}

/** Items in the category stay, uncategorised (FK on delete set null). */
export async function deleteCategory(id: string): Promise<Result> {
  const { error } = await supabase.from("categories").delete().eq("id", id);
  return error ? fail(dbError(error.message)) : { ok: true };
}

export async function saveMenuItem(
  r: Pick<Restaurant, "id" | "setup_step">,
  f: { id?: string; name: string; description: string; price: string; category_id: string | null; is_available: boolean; photo: string | null },
): Promise<Result> {
  const name = f.name.trim();
  if (!name) return fail("Nama menu wajib diisi");
  if (name.length > 80) return fail("Nama menu maksimal 80 huruf");
  if (f.description.trim().length > 200) return fail("Deskripsi maksimal 200 huruf");
  const digits = f.price.replace(/\D/g, "");
  if (!digits) return fail("Harga harus angka bulat");
  const price = Number(digits);
  if (price > 10_000_000) return fail("Harga terlalu besar");
  const row = { name, description: f.description.trim() || null, price, category_id: f.category_id, is_available: f.is_available };

  let id = f.id;
  if (id) {
    const { error } = await supabase.from("menu_items").update(row).eq("id", id);
    if (error) return fail(dbError(error.message));
  } else {
    const { count } = await supabase.from("menu_items").select("id", { count: "exact", head: true }).eq("restaurant_id", r.id);
    const { data, error } = await supabase.from("menu_items").insert({ ...row, restaurant_id: r.id, sort: count ?? 0 }).select("id").single();
    if (error) return fail(dbError(error.message));
    id = data.id as string;
  }
  const photoErr = await withPhoto(r.id, f.photo, "menu_items", id);
  if (photoErr) return { ...photoErr, id };
  const stepErr = await bumpSetup(r, 2);
  return stepErr ? { ok: false, error: stepErr, id } : { ok: true, id };
}

export async function setMenuItemAvailable(id: string, available: boolean): Promise<Result> {
  const { error } = await supabase.from("menu_items").update({ is_available: available }).eq("id", id);
  return error ? fail(dbError(error.message)) : { ok: true };
}

export async function deleteMenuItem(id: string): Promise<Result> {
  const { error } = await supabase.from("menu_items").delete().eq("id", id);
  return error ? fail(dbError(error.message)) : { ok: true };
}

export async function addTable(r: Pick<Restaurant, "id" | "setup_step">, f: { number: string; capacity: number; reservable: boolean }): Promise<Result> {
  const number = Number(f.number);
  if (!Number.isInteger(number) || number < 1 || number > 999) return fail("Nomor meja mulai dari 1");
  if (f.capacity < 1 || f.capacity > 50) return fail("Kapasitas 1–50");
  const { data, error } = await supabase.from("tables").insert({ number, capacity: f.capacity, reservable: f.reservable, restaurant_id: r.id }).select("id").single();
  if (error) return fail(/duplicate|unique/i.test(error.message) ? `Meja ${number} sudah ada.` : dbError(error.message));
  await bumpSetup(r, 3); // a failure here is surfaced by "Selesai" in setup/meja, which bumps again
  return { ok: true, id: data.id as string };
}

export async function updateTable(id: string, patch: { capacity?: number; reservable?: boolean; active?: boolean }): Promise<Result> {
  const { error } = await supabase.from("tables").update(patch).eq("id", id);
  return error ? fail(dbError(error.message)) : { ok: true };
}

export async function deleteTable(id: string): Promise<Result> {
  const { error } = await supabase.from("tables").delete().eq("id", id);
  return error ? fail(dbError(error.message)) : { ok: true };
}
