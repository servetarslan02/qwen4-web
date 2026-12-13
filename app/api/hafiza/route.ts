import { NextResponse } from "next/server";
import {
  hafizaAra,
  hafizaListele,
  hafizaEkle,
  hafizaArsivle,
  hafizaOzet,
} from "../../../lib/hafiza-db";

// GET  /api/hafiza?q&tur&kategori&durum  → arama/listeleme {kayitlar, ozet}
// POST /api/hafiza  {icerik, tur?, kategori?, anahtarKelimeler?} → kayıt ekle
// DELETE /api/hafiza?id=N → kaydı arşivle

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const sorgu = searchParams.get("q") ?? "";
    const tur = searchParams.get("tur") ?? "";
    const kategori = searchParams.get("kategori") ?? "";
    const durum = searchParams.get("durum") ?? "";

    const kayitlar = sorgu.trim()
      ? hafizaAra(sorgu, 200, durum)
      : hafizaListele({ tur, kategori, durum, limit: 200 });

    return NextResponse.json({ kayitlar, ozet: hafizaOzet() });
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const govde = (await req.json()) as {
      icerik?: string;
      tur?: string;
      kategori?: string;
      anahtarKelimeler?: string;
    };
    if (!govde.icerik?.trim()) {
      return NextResponse.json({ hata: true, mesaj: "içerik gerekli" }, { status: 400 });
    }
    const sonuc = hafizaEkle({
      icerik: govde.icerik,
      tur: govde.tur,
      kategori: govde.kategori,
      anahtarKelimeler: govde.anahtarKelimeler,
      oturum: "web-konsol",
    });
    return NextResponse.json({
      ok: true,
      id: sonuc.id,
      yeni: sonuc.yeni,
      mesaj: sonuc.yeni ? "Kayıt eklendi" : "Bu kayıt zaten mevcut",
    });
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    if (!Number.isFinite(id)) {
      return NextResponse.json({ hata: true, mesaj: "geçerli id gerekli" }, { status: 400 });
    }
    const oldu = hafizaArsivle(id);
    return NextResponse.json({
      ok: oldu,
      mesaj: oldu ? "Kayıt arşivlendi" : "Kayıt arşivlenemedi (zaten arşivli ya da yok)",
    });
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}