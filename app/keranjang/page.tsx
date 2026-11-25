import type { Metadata } from "next";
import { KeranjangView } from "./view";

export const metadata: Metadata = { title: "Keranjang" };

export default function KeranjangPage() {
  return <KeranjangView />;
}
