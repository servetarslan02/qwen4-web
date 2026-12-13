import { NextResponse } from "next/server";
import { JARVIS_SESSION_DB } from "../../../lib/paths";

export async function GET() {
  try {
    const Database = (await import("better-sqlite3")).default;
    const dbPath = JARVIS_SESSION_DB;
    const db = new Database(dbPath, { readonly: true, fileMustExist: true });
    const satirlar = db
      .prepare(
        `SELECT s.id, s.title, s.created_at, s.working_dir, s.starred, s.parent_id,
                s.input_tokens, s.output_tokens, s.cost,
                (SELECT COUNT(*) FROM session_items i WHERE i.session_id = s.id) AS kayit
         FROM sessions s
         ORDER BY s.created_at DESC
         LIMIT 100`
      )
      .all();
    db.close();
    return NextResponse.json({ oturumlar: satirlar });
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}