// Database tests (RLS, order state machine, server-side totals, notifications) on in-memory Postgres (PGlite).
// Run: npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
const db = new PGlite();
const q = (s, p) => db.query(s, p);
// Minimal Supabase stubs
await db.exec(`
-- New Supabase projects: no default table grants to API roles (only functions get default EXECUTE).
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create publication supabase_realtime;
create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
grant select on storage.objects to anon;
grant usage on schema public, auth to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated;
`);
import { readdirSync } from "node:fs";
const dir = new URL("../migrations/", import.meta.url);
for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), "utf8"));
console.log("OK migration applied");

const as = async (uid, fn) => {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  try { return await fn(); } finally { await db.exec(`reset role; select set_config('request.jwt.claim.sub','',false);`); }
};
const expectErr = async (label, fn) => {
  try { await fn(); console.log("FAIL (should be blocked):", label); process.exitCode = 1; }
  catch (e) { console.log("OK blocked:", label, "->", e.message.slice(0, 70)); }
};
const ok = (label, cond) => { console.log(cond ? "OK" : "FAIL", label); if (!cond) process.exitCode = 1; };

const owner = (await q(`insert into auth.users (email, raw_user_meta_data) values ('o@x','{"role":"owner","full_name":"Tini"}') returning id`)).rows[0].id;
ok("sign-up metadata cannot grant owner", (await q(`select role from profiles where id=$1`, [owner])).rows[0].role === "customer");
await q(`update profiles set role='owner' where id=$1`, [owner]); // owners come from become_owner(); tests set it directly
const cust = (await q(`insert into auth.users (email) values ('c@x') returning id`)).rows[0].id;
const cust2 = (await q(`insert into auth.users (email) values ('c2@x') returning id`)).rows[0].id;
ok("profile roles from metadata", (await q(`select role from profiles where id=$1`, [owner])).rows[0].role === "owner");

await expectErr("owner seeds internal counters on insert", () => as(owner, () => q(`insert into restaurants (owner_id,name,slug,order_seq) values ($1,'Z','z',5)`, [owner])));
const rid = await as(owner, async () => (await q(`insert into restaurants (owner_id,name,slug) values ($1,'Warung Bu Tini','warung-bu-tini') returning id`, [owner])).rows[0].id);
ok("new outlet has no trial until the owner starts it", (await q(`select trial_ends_at from restaurants where id=$1`, [rid])).rows[0].trial_ends_at === null);
await as(owner, () => q(`select start_trial()`));
await q(`update restaurants set is_open = true, order_seq = 411 where id = $1`, [rid]);
await expectErr("customer creates restaurant", () => as(cust, () => q(`insert into restaurants (owner_id,name,slug) values ($1,'X','x')`, [cust])));
const items = await as(owner, async () => {
  await q(`insert into tables (restaurant_id,number,capacity) values ($1,12,4),($1,13,4)`, [rid]);
  await q(`update tables set active=false where number=13 and restaurant_id=$1`, [rid]);
  return (await q(`insert into menu_items (restaurant_id,name,price,is_available) values ($1,'Nasi Ayam Penyet',28000,true),($1,'Tempe Mendoan',12000,true),($1,'Soto Ayam',24000,true),($1,'Gurame',65000,false) returning id`, [rid])).rows.map((r) => r.id);
});
await expectErr("customer edits menu price", async () => {
  const r = await as(cust, () => q(`update menu_items set price=1 where restaurant_id=$1 returning id`, [rid]));
  if (!r.rows.length) throw new Error("0 rows (RLS)");
});
await expectErr("owner changes own role", () => as(owner, () => q(`update profiles set role='customer' where id=$1`, [owner])));
await db.exec("set role anon");
const anonCount = (await q(`select count(*)::int n from menu_items`)).rows[0].n;
await db.exec("reset role");
ok("anon can read menu", anonCount === 4);

const t12 = (await q(`select id from tables where number=12`)).rows[0].id;
const t13 = (await q(`select id from tables where number=13`)).rows[0].id;
const cart = JSON.stringify([{ menu_item_id: items[0], qty: 3 }, { menu_item_id: items[1], qty: 2 }, { menu_item_id: items[2], qty: 2 }]);
const order = await as(cust, async () => (await q(`select * from create_order($1,'dine_in',$2,$3::jsonb,'tanpa sambal')`, [rid, t12, cart])).rows[0]);
ok(`order code A-0412 (got ${order.code})`, order.code === "A-0412");
ok(`server total 156000 (got ${order.total})`, order.total === 156000);
await expectErr("order with unavailable item", () => as(cust, () => q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t12, JSON.stringify([{ menu_item_id: items[3], qty: 1 }])])));
await expectErr("order on inactive table 13", () => as(cust, () => q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t13, cart])));
await expectErr("direct insert into orders", () => as(cust, () => q(`insert into orders (code,restaurant_id,customer_id,type,total) values ('X',$1,$2,'bawa_pulang',1)`, [rid, cust])));
await expectErr("customer edits total", () => as(cust, () => q(`update orders set total=1 where id=$1`, [order.id])));
ok("other customer cannot see order", (await as(cust2, () => q(`select * from orders`))).rows.length === 0);
ok("owner sees order items", (await as(owner, () => q(`select count(*)::int n from order_items`))).rows[0].n === 3);
ok("owner can read customer profile", (await as(owner, () => q(`select * from profiles where id=$1`, [cust]))).rows.length === 1);

await expectErr("customer marks own order selesai", () => as(cust, () => q(`update orders set status='selesai' where id=$1`, [order.id])));
await expectErr("owner jumps baru to selesai", () => as(owner, () => q(`update orders set status='selesai' where id=$1`, [order.id])));
await as(owner, () => q(`update orders set status='diproses' where id=$1`, [order.id]));
await expectErr("customer cancels after diproses", () => as(cust, () => q(`update orders set status='dibatalkan' where id=$1`, [order.id])));
await as(owner, () => q(`update orders set status='siap' where id=$1`, [order.id]));
await as(owner, () => q(`update orders set status='selesai' where id=$1`, [order.id]));
const done = (await q(`select accepted_at, ready_at, completed_at from orders where id=$1`, [order.id])).rows[0];
ok("timestamps set", !!(done.accepted_at && done.ready_at && done.completed_at));

const o2 = await as(cust, async () => (await q(`select * from create_order($1,'bawa_pulang',null,$2::jsonb)`, [rid, cart])).rows[0]);
ok(`second code A-0413 (got ${o2.code})`, o2.code === "A-0413");
await as(cust, () => q(`update orders set status='dibatalkan' where id=$1`, [o2.id]));
ok("cancelled_by customer", (await q(`select cancelled_by from orders where id=$1`, [o2.id])).rows[0].cancelled_by === "customer");

await q(`insert into payments (order_id, method, status, amount) values ($1,'qris','lunas',156000)`, [order.id]);
await expectErr("customer inserts payment", () => as(cust, () => q(`insert into payments (order_id, method, status, amount) values ($1,'qris','lunas',1)`, [order.id])));

const notes = (await q(`select title from notifications where user_id=$1 order by created_at`, [owner])).rows.map((r) => r.title);
ok(`owner notifications: ${notes.join(" | ")}`, notes.includes("Pesanan baru") && notes.includes("Pembayaran masuk") && notes.includes("Pesanan dibatalkan pelanggan"));
const cn = (await as(cust, () => q(`select title from notifications`))).rows.map((r) => r.title);
ok(`customer notifications: ${cn.join(" | ")}`, cn.includes("Pesanan selesai"));
ok("customer cannot read owner notifications", !cn.includes("Pesanan baru"));

await q(`update restaurants set opening_hours = (select jsonb_object_agg(d, '{"open":"08:00","close":"21:00"}'::jsonb) from unnest(array['mon','tue','wed','thu','fri','sat','sun']) d) where id=$1`, [rid]);
const resDate = (await q(`select ((now() at time zone 'Asia/Jakarta')::date + 1)::text d`)).rows[0].d;
await expectErr("reservation by direct insert", () => as(cust, () => q(`insert into reservations (restaurant_id, customer_id, date, time, party_size) values ($1,$2,$3,'19:00',4)`, [rid, cust, resDate])));
await expectErr("reservation outside opening hours", () => as(cust, () => q(`select * from create_reservation($1,$2::date,'22:00',2)`, [rid, resDate])));
await expectErr("party bigger than any table", () => as(cust, () => q(`select * from create_reservation($1,$2::date,'19:00',9)`, [rid, resDate])));
const res = await as(cust, async () => (await q(`select * from create_reservation($1,$2::date,'19:00',4)`, [rid, resDate])).rows[0]);
ok(`reservation code R-0001 (got ${res.code})`, res.code === "R-0001");
await expectErr("second active reservation same day", () => as(cust, () => q(`select * from create_reservation($1,$2::date,'19:00',2)`, [rid, resDate])));
await expectErr("slot full (only table 12 is active + fits)", () => as(cust2, () => q(`select * from create_reservation($1,$2::date,'19:00',4)`, [rid, resDate])));
await expectErr("customer confirms own reservation", async () => {
  const r = await as(cust, () => q(`update reservations set status='dikonfirmasi' returning id`));
  if (!r.rows.length) throw new Error("0 rows");
});
await expectErr("owner confirms without a table", () => as(owner, () => q(`update reservations set status='dikonfirmasi'`)));
await as(owner, () => q(`update reservations set status='dikonfirmasi', table_id=$1`, [t12]));
ok("owner confirmed reservation", (await q(`select status from reservations`)).rows[0].status === "dikonfirmasi");

// storage: only the owner may write under "<restaurant_id>/"
await as(owner, () => q(`insert into storage.objects (bucket_id, name) values ('menu-photos', $1)`, [`${rid}/nasi.jpg`]));
ok("owner uploads into own restaurant folder", (await q(`select count(*)::int n from storage.objects`)).rows[0].n === 1);
await expectErr("customer uploads into restaurant folder", () => as(cust, () => q(`insert into storage.objects (bucket_id, name) values ('menu-photos', $1)`, [`${rid}/x.jpg`])));
ok("bucket menu-photos is public with 2 MB limit", (await q(`select public, file_size_limit from storage.buckets where id='menu-photos'`)).rows[0].file_size_limit === "2097152" || (await q(`select file_size_limit::int n from storage.buckets where id='menu-photos'`)).rows[0].n === 2097152);

// paid orders: customer may not cancel; owner still may (refund handled by the restaurant)
const o3 = await as(cust, async () => (await q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t12, cart])).rows[0]);
await q(`insert into payments (order_id, method, status, amount) values ($1,'transfer','lunas',$2)`, [o3.id, o3.total]);
await expectErr("customer cancels a paid order", () => as(cust, () => q(`update orders set status='dibatalkan' where id=$1`, [o3.id])));
await as(owner, () => q(`update orders set status='dibatalkan' where id=$1`, [o3.id]));
ok("owner can cancel a paid order", (await q(`select status from orders where id=$1`, [o3.id])).rows[0].status === "dibatalkan");

// full slots + deposit credit
await q(`update tables set active=true where id=$1`, [t13]); // two 4-seat tables now
const full1 = await as(cust2, async () => (await q(`select * from reservation_full_slots($1,$2::date,4)`, [rid, resDate])).rows);
ok(`19:00 not full with 2 tables (got ${full1.length})`, full1.length === 0);
await as(cust2, () => q(`select * from create_reservation($1,$2::date,'19:00',4)`, [rid, resDate]));
const full2 = await as(cust2, async () => (await q(`select s::text t from reservation_full_slots($1,$2::date,4) s`, [rid, resDate])).rows);
ok(`19:00 full after second booking (got ${full2.map((r) => r.t)})`, full2.length === 1 && full2[0].t === "19:00:00");

const today = (await q(`select (now() at time zone 'Asia/Jakarta')::date::text d`)).rows[0].d;
const dv = (await q(`insert into reservations (restaurant_id, customer_id, date, time, party_size, status, table_id, code) values ($1,$2,$3,'23:00',2,'dikonfirmasi',$4,'') returning id`, [rid, cust, today, t13])).rows[0].id;
await q(`insert into payments (reservation_id, method, status, amount) values ($1,'qris','lunas',50000)`, [dv]);
const credited = await as(cust, async () => (await q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t12, cart])).rows[0]);
ok(`deposit deducted: total ${credited.total} discount ${credited.discount}`, credited.total === 106000 && credited.discount === 50000);
const again = await as(cust, async () => (await q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t12, cart])).rows[0]);
ok(`deposit used only once (2nd discount ${again.discount})`, again.discount === 0 && again.total === 156000);
const stale = (await q(`insert into reservations (restaurant_id, customer_id, date, time, party_size, code, created_at) values ($1,$2,$3,'12:00',2,'',now() - interval '20 minutes') returning id`, [rid, cust2, resDate])).rows[0].id;
const fresh = (await q(`insert into reservations (restaurant_id, customer_id, date, time, party_size, code) values ($1,$2,$3,'13:00',2,'') returning id`, [rid, cust2, resDate])).rows[0].id;
await q(`update reservations set created_at = now() - interval '20 minutes' where id = $1`, [dv]);
await q(`select expire_unpaid_reservations()`);
const st = async (id) => (await q(`select status from reservations where id=$1`, [id])).rows[0].status;
ok(`unpaid >15 min expires (${await st(stale)}), fresh stays (${await st(fresh)}), paid stays (${await st(dv)})`,
  (await st(stale)) === "dibatalkan" && (await st(fresh)) === "menunggu" && (await st(dv)) !== "dibatalkan");
await as(cust2, () => q(`select become_owner()`));
ok("become_owner promotes only the caller", (await q(`select role from profiles where id=$1`, [cust2])).rows[0].role === "owner" && (await q(`select role from profiles where id=$1`, [cust])).rows[0].role === "customer");
await db.exec("set role anon");
await expectErr("anon cannot become owner", () => q(`select public.become_owner()`)).finally(() => db.exec("reset role"));

// ── audit fixes (migration 12) ──
const o4 = await as(cust, async () => (await q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t12, cart])).rows[0]);
await q(`insert into payments (order_id, method, status, amount) values ($1,'qris','belum_bayar',$2)`, [o4.id, o4.total]);
await expectErr("customer cancels while a bill is open", () => as(cust, async () => {
  const r = await q(`update orders set status='dibatalkan' where id=$1 returning id`, [o4.id]);
  if (!r.rows.length) throw new Error("no row");
}));
await expectErr("customer rewrites cancel_reason without cancelling", () => as(cust, () => q(`update orders set cancel_reason='x' where id=$1`, [o4.id])));
const fresh2 = (await q(`select id from reservations where customer_id=$1 and status='menunggu' limit 1`, [cust2])).rows[0]?.id;
if (fresh2) await expectErr("customer assigns a table to own reservation", () => as(cust2, () => q(`update reservations set table_id=$1 where id=$2`, [t12, fresh2])));
await db.exec("set role anon");
await expectErr("anon reads owners' bank numbers", () => q(`select bank_account from payment_settings`)).finally(() => db.exec("reset role"));
await db.exec("set role anon");
ok("anon still reads payment method flags", await q(`select qris from payment_settings`).then(() => true, () => false));
await db.exec("reset role");
const owner2 = (await q(`insert into auth.users (email, raw_user_meta_data) values ('o2@x','{"role":"owner"}') returning id`)).rows[0].id;
await q(`update profiles set role='owner' where id=$1`, [owner2]);
const rid2 = (await q(`insert into restaurants (owner_id,name,slug,is_open,order_prefix,trial_ends_at) values ($1,'Warung Lain','warung-lain',true,'W',now() + interval '7 days') returning id`, [owner2])).rows[0].id;
await q(`insert into reservations (restaurant_id, customer_id, date, time, party_size, code) values ($1,$2,$3,'19:00',2,'')`, [rid2, cust2, resDate]);
ok("second restaurant can also have R-0001", (await q(`select code from reservations where restaurant_id=$1`, [rid2])).rows[0].code === "R-0001");

await as(cust, () => q(`update profiles set username='budi_99' where id=$1`, [cust]));
await expectErr("username with spaces/uppercase", () => as(cust, () => q(`update profiles set username='Budi Santoso' where id=$1`, [cust])));
await expectErr("username taken", () => as(cust2, () => q(`update profiles set username='budi_99' where id=$1`, [cust2])));
ok("owner sees who ordered (username)", (await as(owner, () => q(`select username from profiles where id=$1`, [cust]))).rows[0]?.username === "budi_99");
const gone = (await q(`insert into auth.users (email) values ('gone@x') returning id`)).rows[0].id;
await q(`update profiles set username='gone_user' where id=$1`, [gone]);
const goneOrder = await as(gone, async () => (await q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t12, cart])).rows[0]);
await q(`delete from auth.users where id=$1`, [gone]);
ok("deleting an account keeps the order, anonymised", (await q(`select customer_id from orders where id=$1`, [goneOrder.id])).rows[0]?.customer_id === null);
await as(cust, () => q(`update profiles set terms_accepted_at = now() where id=$1`, [cust]));
ok("terms acceptance is recorded", (await q(`select terms_accepted_at from profiles where id=$1`, [cust])).rows[0].terms_accepted_at !== null);

// ── owner subscription (migration 17) ──
ok("start_trial gives 7 days", (await q(`select trial_ends_at > now() + interval '6 days' and trial_ends_at <= now() + interval '7 days 1 minute' as ok from restaurants where id=$1`, [rid])).rows[0].ok);
await expectErr("trial can be started only once", () => as(owner, () => q(`select start_trial()`)));
await q(`update restaurants set trial_ends_at = now() - interval '1 day', paid_until = null, is_open = true where id=$1`, [rid]);
await expectErr("expired outlet can't take orders", () => as(cust, () => q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t12, cart])));
await q(`update restaurants set is_open = false where id=$1`, [rid]);
await expectErr("owner can't reopen an expired outlet", () => as(owner, () => q(`update restaurants set is_open = true where id=$1`, [rid])));
await expectErr("owner can't extend paid_until directly", () => as(owner, () => q(`update restaurants set paid_until = now() + interval '1 year' where id=$1`, [rid])));
await q(`insert into payments (subscription_restaurant_id, method, status, amount) values ($1,'qris','lunas',249000)`, [rid]);
ok("paid subscription grants 30 days", (await q(`select paid_until > now() + interval '29 days' as ok from restaurants where id=$1`, [rid])).rows[0].ok);
ok("owner sees own subscription bill", (await as(owner, () => q(`select id from payments where subscription_restaurant_id=$1`, [rid]))).rows.length === 1);
ok("customer can't see subscription bills", (await as(cust, () => q(`select id from payments where subscription_restaurant_id is not null`))).rows.length === 0);
await as(owner, () => q(`update restaurants set is_open = true where id=$1`, [rid]));
ok("active outlet can reopen and take orders again", !!(await as(cust, async () => (await q(`select * from create_order($1,'dine_in',$2,$3::jsonb)`, [rid, t12, cart])).rows[0])));

const signed = (await q(`insert into auth.users (email, raw_user_meta_data) values ('t@x','{"terms_accepted":"true"}') returning id`)).rows[0].id;
ok("sign-up consent is recorded", (await q(`select terms_accepted_at from profiles where id=$1`, [signed])).rows[0].terms_accepted_at !== null);
const owner3 = (await q(`insert into auth.users (email) values ('o3@x') returning id`)).rows[0].id;
await q(`update profiles set role='owner' where id=$1`, [owner3]);
const rid3 = (await q(`insert into restaurants (owner_id,name,slug,is_open) values ($1,'Baru','baru',false) returning id`, [owner3])).rows[0].id;
await expectErr("never-activated outlet can't open", () => as(owner3, () => q(`update restaurants set is_open = true where id=$1`, [rid3])));
