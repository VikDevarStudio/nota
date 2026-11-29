import type { MetadataRoute } from "next";
import { listRestaurants } from "@/lib/data/catalog";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://nota-smoky.vercel.app").replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.NEXT_PUBLIC_APP === "owner") return [];
  const restaurants = await listRestaurants();
  return [
    { url: `${SITE}/` },
    { url: `${SITE}/jelajah` },
    { url: `${SITE}/unduh` },
    ...restaurants.map((r) => ({ url: `${SITE}/r/${r.slug}` })),
    ...["privasi", "syarat", "refund", "cookie", "aksesibilitas"].map((p) => ({ url: `${SITE}/legal/${p}` })),
  ];
}
