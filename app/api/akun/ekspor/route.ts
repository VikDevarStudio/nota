import { NextResponse } from "next/server";
import { exportMyData } from "@/lib/data/export";

/** Download "Unduh data saya" as JSON (cookie session; responses aren't readable cross-site). */
export async function GET() {
  const data = await exportMyData();
  if (!data) return NextResponse.json({ error: "Masuk dulu." }, { status: 401 });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="data-nota.json"', "cache-control": "no-store" },
  });
}
