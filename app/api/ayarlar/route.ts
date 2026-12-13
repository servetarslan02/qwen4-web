import { NextResponse } from "next/server";
import { ayarlariOku, ayarlariYaz } from "../../../lib/ayarlar-sunucu";
import type { Ayarlar } from "../../../lib/ayarlar";

export async function GET() {
  const ayarlar = await ayarlariOku();
  return NextResponse.json(ayarlar);
}

export async function PUT(req: Request) {
  try {
    const gelen = (await req.json()) as Partial<Ayarlar>;
    const yeni = await ayarlariYaz(gelen);
    return NextResponse.json(yeni);
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}