import { NextResponse } from "next/server";
import { JARVIS_SESSION_DB } from "../../../../lib/paths";

// /api/gecmis/<oturum-id> — tek bir terminal oturumunun mesaj dökümü.
// Salt okuma; sohbet web'de kendi yerinde devam eder.

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ hata: true, mesaj: "geçersiz oturum kimliği" }, { status: 400 });
  }
  try {
    const Database = (await import("better-sqlite3")).default;
    const dbPath = JARVIS_SESSION_DB;
    const db = new Database(dbPath, { readonly: true, fileMustExist: true });
    const oturum = db
      .prepare("SELECT id, title, created_at FROM sessions WHERE id = ?")
      .get(id) as { id: string; title: string; created_at: number } | undefined;
    if (!oturum) {
      db.close();
      return NextResponse.json({ hata: true, mesaj: "oturum bulunamadı" }, { status: 404 });
    }
    const kayitlar = db
      .prepare(
        `SELECT item_type, message_json FROM session_items
         WHERE session_id = ? ORDER BY position ASC`
      )
      .all(id) as { item_type: string; message_json: string }[];
    db.close();
    return NextResponse.json({ oturum, kayitlar });
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}