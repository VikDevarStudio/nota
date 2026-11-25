import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nota",
    short_name: "Nota",
    description: "Pesan dari meja, tanpa antre.",
    start_url: "/",
    display: "standalone",
    background_color: "#1F3FB8",
    theme_color: "#1F3FB8",
    lang: "id",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
