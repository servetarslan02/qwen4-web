import { NextResponse } from "next/server";
import { todoListele, todoOlustur, todoGuncelle, todoSil } from "../../../lib/todos";

// /api/todos — yapılacaklar listesi (listele/ekle/durum/sil).
export async function GET() {
  try {
    return NextResponse.json({ todos: await todoListele() });
  } catch (e) {
    return NextResponse.json({ hata: true, mesaj: String(e) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let govde: { aciklamalar?: string[] };
  try {
    govde = (await req.json()) as { aciklamalar?: string[] };
  } catch {
    return NextResponse.json({ hata: true, mesaj: "geçersiz gövde" }, { status: 400 });
  }
  const aciklamalar = (govde.aciklamalar ?? []).filter((a) => String(a).trim());
  if (aciklamalar.length === 0) {
    return NextResponse.json({ hata: true, mesaj: "en az bir açıklama gerekli" }, { status: 400 });
  }
  const eklenen = await todoOlustur(aciklamalar);
  return NextResponse.json({ eklenen });
}

export async function PATCH(req: Request) {
  let govde: { id?: string; durum?: string };
  try {
    govde = (await req.json()) as { id?: string; durum?: string };
  } catch {
    return NextResponse.json({ hata: true, mesaj: "geçersiz gövde" }, { status: 400 });
  }
  const durumlar = ["bekliyor", "yapiliyor", "tamam"] as const;
  if (!govde.id || !durumlar.includes(govde.durum as (typeof durumlar)[number])) {
    return NextResponse.json({ hata: true, mesaj: "id ve geçerli durum gerekli" }, { status: 400 });
  }
  const oldu = await todoGuncelle(govde.id, govde.durum as (typeof durumlar)[number]);
  if (!oldu) return NextResponse.json({ hata: true, mesaj: "kayıt bulunamadı" }, { status: 404 });
  return NextResponse.json({ tamam: true });
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ hata: true, mesaj: "id gerekli" }, { status: 400 });
  const oldu = await todoSil(id);
  if (!oldu) return NextResponse.json({ hata: true, mesaj: "kayıt bulunamadı" }, { status: 404 });
  return NextResponse.json({ tamam: true });
}