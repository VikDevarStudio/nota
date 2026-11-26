import type { MetadataRoute } from "next";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://nota-smoky.vercel.app").replace(/\/$/, "");

/** Public catalogue is indexable; the owner app and private pages are not. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.NEXT_PUBLIC_APP === "owner") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: ["/", "/jelajah", "/r/", "/legal/", "/unduh"], disallow: ["/api/", "/owner", "/akun", "/pesanan", "/reservasi", "/bayar", "/keranjang", "/notifikasi", "/masuk"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
