"use server";

import { revalidateTag, updateTag } from "next/cache";
import { sniffImage } from "@/lib/image-type";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { CATALOG_TAG } from "@/lib/data/catalog";
import { createClient } from "@/lib/supabase/server";

/**
 * Owner mutations (FR-01..FR-04, NFR-06). Every action re-checks the role on the server;
 * RLS (is_restaurant_owner) is the final guard. All return ActionResult for useActionState.
 */
export type ActionResult = { ok: boolean; error?: string; id?: string };
const OK: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });

type Db = Awaited<ReturnType<typeof createClient>>;

/** updateTag only works inside Server Actions; the mobile JSON bridge (route handler) falls back to revalidateTag. */
function refreshCatalog() {
  try {
    updateTag(CATALOG_TAG);
  } catch {
    revalidateTag(CATALOG_TAG, "max");
  }
}

async function ownerContext() {
  const user = await requireRole("owner");
  const db = await createClient();
  const { data: r } = await db.from("restaurants").select("id, setup_step").eq("owner_id", user.id).maybeSingle();
  return { user, db, restaurant: r };
}

async function requireRestaurant() {
  const ctx = await ownerContext();
  if (!ctx.restaurant) throw new Error("Lengkapi profil restoran dulu");
  return { ...ctx, restaurant: ctx.restaurant };
}

function dbError(message: string) {
  if (/Langganan berakhir/.test(message)) return "Langganan berakhir. Perpanjang dulu di Pengaturan → Langganan untuk membuka restoran.";
  if (/duplicate key|unique/i.test(message)) return "Data sudah ada (nama atau nomor sama).";
  if (/row-level security|permission/i.test(message)) return "Kamu tidak punya akses untuk mengubah ini.";
  return "Gagal menyimpan. Coba lagi.";
}

async function bumpSetup(db: Db, restaurantId: string, current: number, reached: number) {
  if (reached > current) await db.from("restaurants").update({ setup_step: reached }).eq("id", restaurantId);
}

const MAX_PHOTO = 2 * 1024 * 1024;

/** Uploads to storage bucket menu-photos under "<restaurant_id>/" (storage RLS checks ownership). */
async function uploadPhoto(db: Db, restaurantId: string, file: FormDataEntryValue | null): Promise<string | null | Error> {
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_PHOTO) return new Error("Foto maksimal 2 MB.");
  // Trust the file's bytes, not the browser-declared type or name.
  const ext = sniffImage(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!ext) return new Error("Foto harus JPG, PNG, atau WEBP.");
  const path = `${restaurantId}/${crypto.randomUUID()}.${ext}`;
  const contentType = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  const { error } = await db.storage.from("menu-photos").upload(path, file, { contentType, upsert: false });
  if (error) return new Error("Foto gagal diunggah.");
  return db.storage.from("menu-photos").getPublicUrl(path).data.publicUrl;
}

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "restoran";

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const time = z.string().regex(/^([01]\d|2[0-3])[:.][0-5]\d$/, "Format jam HH.MM").transform((t) => t.replace(".", ":"));

const profileSchema = z.object({
  name: z.string().trim().min(2, "Nama restoran minimal 2 huruf").max(80),
  address: z.string().trim().max(160).optional(),
  cuisine: z.string().trim().max(60).optional(),
  open: time,
  close: time,
});

// ── FR-01: profil (setup step 1) ─────────────────────────────────────────
export async function saveProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { user, db, restaurant } = await ownerContext();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address") || undefined,
    cuisine: formData.get("cuisine") || undefined,
    open: formData.get("open"),
    close: formData.get("close"),
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Data belum lengkap");
  const days = DAY_KEYS.filter((d) => formData.get(`day_${d}`) === "on");
  if (days.length === 0) return fail("Pilih minimal satu hari buka.");
  const { name, address, cuisine, open, close } = parsed.data;
  const opening_hours = Object.fromEntries(days.map((d) => [d, { open, close }]));
  const fields = { name, address: address ?? null, cuisine: cuisine ?? null, opening_hours };

  let id = restaurant?.id;
  if (id) {
    const { error } = await db.from("restaurants").update(fields).eq("id", id);
    if (error) return fail(dbError(error.message));
  } else {
    const base = slugify(name);
    for (let attempt = 0; attempt < 3 && !id; attempt++) {
      const slug = attempt === 0 ? base : `${base}-${Math.random().toString(36).slice(2, 6)}`;
      const prefix = (name.match(/[a-z]/i)?.[0] ?? "A").toUpperCase();
      const { data, error } = await db
        .from("restaurants")
        .insert({ ...fields, owner_id: user.id, slug, order_prefix: prefix, setup_step: 1 })
        .select("id")
        .single();
      if (data) id = data.id;
      else if (error && !/duplicate key|unique/i.test(error.message)) return fail(dbError(error.message));
    }
    if (!id) return fail("Nama restoran sudah dipakai. Coba nama lain.");
    await db.from("payment_settings").insert({ restaurant_id: id });
  }

  const photo = await uploadPhoto(db, id, formData.get("photo"));
  if (photo instanceof Error) return fail(photo.message);
  if (photo) await db.from("restaurants").update({ photo_url: photo }).eq("id", id);

  if (restaurant) await bumpSetup(db, id, restaurant.setup_step, 1);
  refreshCatalog();
  return { ok: true, id };
}

// ── FR-04: buka / tutup ──────────────────────────────────────────────────
export async function setRestaurantOpen(isOpen: boolean): Promise<ActionResult> {
  const { db, restaurant } = await requireRestaurant();
  const { error } = await db.from("restaurants").update({ is_open: isOpen }).eq("id", restaurant.id);
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return OK;
}

/** Marks the 3-step setup finished (NFR-06). */
export async function finishSetup(): Promise<ActionResult> {
  const { db, restaurant } = await requireRestaurant();
  await bumpSetup(db, restaurant.id, restaurant.setup_step, 3);
  return OK;
}

// ── FR-02: kategori ──────────────────────────────────────────────────────
const categoryName = z.string().trim().min(1, "Nama kategori wajib diisi").max(40);

export async function addCategory(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { db, restaurant } = await requireRestaurant();
  const name = categoryName.safeParse(formData.get("name"));
  if (!name.success) return fail(name.error.issues[0].message);
  const { count } = await db.from("categories").select("id", { count: "exact", head: true }).eq("restaurant_id", restaurant.id);
  const { data, error } = await db.from("categories").insert({ restaurant_id: restaurant.id, name: name.data, sort: count ?? 0 }).select("id").single();
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return { ok: true, id: data.id };
}

export async function renameCategory(id: string, rawName: string): Promise<ActionResult> {
  const { db } = await requireRestaurant();
  const name = categoryName.safeParse(rawName);
  if (!name.success) return fail(name.error.issues[0].message);
  const { error } = await db.from("categories").update({ name: name.data }).eq("id", id);
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return OK;
}

/** Items in the category stay, uncategorised (category_id → null via FK). */
export async function deleteCategory(id: string): Promise<ActionResult> {
  const { db } = await requireRestaurant();
  const { error } = await db.from("categories").delete().eq("id", id);
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return OK;
}

// ── FR-02 / FR-04: item menu ─────────────────────────────────────────────
const itemSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Nama menu wajib diisi").max(80),
  description: z.string().trim().max(200).optional(),
  price: z.coerce.number().int("Harga harus angka bulat").min(0).max(10_000_000, "Harga terlalu besar"),
  category_id: z.uuid().optional(),
  is_available: z.boolean(),
});

export async function saveMenuItem(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { db, restaurant } = await requireRestaurant();
  const parsed = itemSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    description: formData.get("description") || undefined,
    price: String(formData.get("price") ?? "").replace(/\D/g, "") || "x",
    category_id: formData.get("category_id") || undefined,
    is_available: formData.get("is_available") !== "off",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Data belum lengkap");
  const { id, ...fields } = parsed.data;
  if (fields.category_id) {
    const { count } = await db.from("categories").select("id", { count: "exact", head: true }).eq("id", fields.category_id).eq("restaurant_id", restaurant.id);
    if (!count) return fail("Kategori tidak dikenal.");
  }
  const row = { ...fields, description: fields.description ?? null, category_id: fields.category_id ?? null };

  let itemId = id;
  if (itemId) {
    const { error } = await db.from("menu_items").update(row).eq("id", itemId);
    if (error) return fail(dbError(error.message));
  } else {
    const { count } = await db.from("menu_items").select("id", { count: "exact", head: true }).eq("restaurant_id", restaurant.id);
    const { data, error } = await db.from("menu_items").insert({ ...row, restaurant_id: restaurant.id, sort: count ?? 0 }).select("id").single();
    if (error) return fail(dbError(error.message));
    itemId = data.id;
  }

  const photo = await uploadPhoto(db, restaurant.id, formData.get("photo"));
  if (photo instanceof Error) return fail(photo.message);
  if (photo) await db.from("menu_items").update({ photo_url: photo }).eq("id", itemId);

  await bumpSetup(db, restaurant.id, restaurant.setup_step, 2);
  refreshCatalog();
  return { ok: true, id: itemId };
}

export async function setMenuItemAvailable(id: string, available: boolean): Promise<ActionResult> {
  const { db } = await requireRestaurant();
  const { error } = await db.from("menu_items").update({ is_available: available }).eq("id", id);
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return OK;
}

export async function deleteMenuItem(id: string): Promise<ActionResult> {
  const { db } = await requireRestaurant();
  const { error } = await db.from("menu_items").delete().eq("id", id);
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return OK;
}

// ── FR-03: meja ──────────────────────────────────────────────────────────
const tableSchema = z.object({
  number: z.coerce.number().int().min(1, "Nomor meja mulai dari 1").max(999),
  capacity: z.coerce.number().int().min(1, "Kapasitas minimal 1").max(50, "Kapasitas maksimal 50"),
  reservable: z.boolean(),
});

export async function addTable(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { db, restaurant } = await requireRestaurant();
  const parsed = tableSchema.safeParse({
    number: formData.get("number"),
    capacity: formData.get("capacity"),
    reservable: formData.get("reservable") !== "off",
  });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Data belum lengkap");
  const { data, error } = await db.from("tables").insert({ ...parsed.data, restaurant_id: restaurant.id }).select("id").single();
  if (error) return fail(/duplicate|unique/i.test(error.message) ? `Meja ${parsed.data.number} sudah ada.` : dbError(error.message));
  await bumpSetup(db, restaurant.id, restaurant.setup_step, 3);
  refreshCatalog();
  return { ok: true, id: data.id };
}

export async function updateTable(
  id: string,
  patch: { capacity?: number; reservable?: boolean; active?: boolean },
): Promise<ActionResult> {
  const { db } = await requireRestaurant();
  const parsed = z
    .object({ capacity: z.number().int().min(1).max(50).optional(), reservable: z.boolean().optional(), active: z.boolean().optional() })
    .safeParse(patch);
  if (!parsed.success) return fail("Data meja tidak valid");
  const { error } = await db.from("tables").update(parsed.data).eq("id", id);
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return OK;
}

export async function deleteTable(id: string): Promise<ActionResult> {
  const { db } = await requireRestaurant();
  const { error } = await db.from("tables").delete().eq("id", id);
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return OK;
}

// ── FR-12: metode pembayaran ─────────────────────────────────────────────
const paymentSchema = z.object({
  online_enabled: z.boolean(),
  qris: z.boolean(),
  transfer: z.boolean(),
  ewallet: z.boolean(),
  bank_name: z.string().trim().max(40).nullable(),
  bank_account: z.string().trim().max(40).nullable(),
  bank_holder: z.string().trim().max(80).nullable(),
  ewallet_number: z.string().trim().max(30).nullable(),
});

/** Saves which online methods customers can use (Snap channels follow these switches). */
export async function savePaymentSettings(raw: z.input<typeof paymentSchema>): Promise<ActionResult> {
  const { db, restaurant } = await requireRestaurant();
  const parsed = paymentSchema.safeParse(raw);
  if (!parsed.success) return fail("Data metode pembayaran tidak valid.");
  const s = parsed.data;
  if (s.online_enabled && !s.qris && !s.transfer && !s.ewallet) return fail("Aktifkan minimal satu metode, atau matikan pembayaran online.");
  // Row is created with the restaurant; plain update avoids upsert needing SELECT on the bank columns.
  const { error } = await db.from("payment_settings").update(s).eq("restaurant_id", restaurant.id);
  if (error) return fail(dbError(error.message));
  refreshCatalog();
  return OK;
}
