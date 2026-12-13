// Terminal Jarvis oturum geçmişi — salt okuma (session.db).
// list_sessions / read_session eşdeğeri.

import BetterSqlite3 from "better-sqlite3";
import { JARVIS_SESSION_DB } from "./paths";

const DB_YOLU = JARVIS_SESSION_DB;

let dbÖrnek: InstanceType<typeof BetterSqlite3> | null = null;
function dbAç() {
  if (dbÖrnek) return dbÖrnek;
  dbÖrnek = new BetterSqlite3(DB_YOLU, { readonly: true, fileMustExist: true });
  return dbÖrnek;
}

export type OturumOzet = {
  id: string;
  baslik: string;
  olusturma: string;
  kayit: number;
};

export function oturumListele(limit = 15): OturumOzet[] {
  const db = dbAç();
  const satirlar = db
    .prepare(
      `SELECT s.id, COALESCE(s.title, '') AS baslik, s.created_at,
              (SELECT COUNT(*) FROM session_items i WHERE i.session_id = s.id) AS kayit
       FROM sessions s ORDER BY s.created_at DESC LIMIT ?`
    )
    .all(limit) as { id: string; baslik: string; created_at: unknown; kayit: number }[];
  // created_at hem saniye hem ms hem ISO metin olabilir — esnek ayrıştır
  const tarihAyikla = (v: unknown): string => {
    let t = 0;
    if (typeof v === "number") t = v;
    else if (typeof v === "string") {
      const sayi = Number(v);
      if (Number.isFinite(sayi) && sayi > 0) t = sayi;
      else { const d = new Date(v); t = Number.isNaN(d.getTime()) ? 0 : d.getTime(); }
    }
    if (t <= 0) return "?";
    if (t < 1e12) t *= 1000; // saniyeyse ms'ye çevir
    const d = new Date(t);
    return Number.isNaN(d.getTime()) ? "?" : d.toISOString().slice(0, 16).replace("T", " ");
  };
  return satirlar.map((s) => ({
    id: s.id,
    baslik: s.baslik || "(başlıksız)",
    olusturma: tarihAyikla(s.created_at),
    kayit: s.kayit,
  }));
}

// message_json içinden serbest metni ayıkla (yapı bilinmiyorsa esnek davran)
function metinAyikla(json: string): string {
  try {
    const j = JSON.parse(json) as unknown;
    const parcalar: string[] = [];
    const gez = (x: unknown) => {
      if (typeof x === "string") {
        parcalar.push(x);
      } else if (Array.isArray(x)) {
        x.forEach(gez);
      } else if (x && typeof x === "object") {
        const o = x as Record<string, unknown>;
        for (const anahtar of ["text", "content", "message", "role"]) {
          if (anahtar in o && typeof o[anahtar] !== "object") gez(o[anahtar]);
          else if (anahtar in o) gez(o[anahtar]);
        }
      }
    };
    gez(j);
    return parcalar.join(" ").replace(/\s+/g, " ").trim();
  } catch {
    return json.slice(0, 400);
  }
}

export function oturumOku(id: string, limit = 30, karakter = 12000): string {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return "hata: geçersiz oturum kimliği";
  const db = dbAç();
  const oturum = db
    .prepare("SELECT id, title FROM sessions WHERE id = ?")
    .get(id) as { id: string; title: string } | undefined;
  if (!oturum) return `hata: oturum bulunamadı (${id})`;
  const kayitlar = db
    .prepare(
      `SELECT item_type, message_json FROM session_items
       WHERE session_id = ? ORDER BY position ASC`
    )
    .all(id) as { item_type: string; message_json: string }[];

  const satirlar: string[] = [`Oturum: ${oturum.title || id}`, ""];
  let uzunluk = 0;
  for (const k of kayitlar) {
    const metin = metinAyikla(k.message_json);
    if (!metin || metin.length < 3) continue;
    const kesikMetin = metin.length > 1500 ? metin.slice(0, 1500) + "…" : metin;
    const satir = `[${k.item_type}] ${kesikMetin}`;
    if (uzunluk + satir.length > karakter) {
      satirlar.push("…(kalan kayıtlar kırpıldı)");
      break;
    }
    satirlar.push(satir);
    uzunluk += satir.length;
    if (satirlar.length >= limit * 2) {
      satirlar.push("…(kayıt sınırı)");
      break;
    }
  }
  return satirlar.join("\n");
}