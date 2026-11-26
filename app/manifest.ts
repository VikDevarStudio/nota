import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  const owner = process.env.NEXT_PUBLIC_APP === "owner";
  return {
    name: owner ? "Nota Resto" : "Nota",
    short_name: owner ? "Nota Resto" : "Nota",
    description: owner ? "Kelola pesanan, menu, dan reservasi restoranmu." : "Pesan dari meja, tanpa antre.",
    start_url: owner ? "/owner/ringkasan" : "/",
    display: "standalone",
    background_color: "#1F3FB8",
    theme_color: "#1F3FB8",
    lang: "id",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
