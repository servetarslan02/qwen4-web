// Jarvis hafıza motoruna Node tarafı erişim (aynı SQLite şeması, Python motoruyla WAL üzerinden paylaşılır).

import { llamaHeaders } from "./llama";
import { JARVIS_MEMORY_DB, LLAMA_URL } from "./paths";

const DB_YOLU = JARVIS_MEMORY_DB;

const TR_ESLESME: [RegExp, string][] = [
  [/İ/g, "i"],
  [/I/g, "i"],
  [/ı/g, "i"],
  [/Ş/g, "s"],
  [/ş/g, "s"],
  [/Ğ/g, "g"],
  [/ğ/g, "g"],
  [/Ü/g, "u"],
  [/ü/g, "u"],
  [/Ö/g, "o"],
  [/ö/g, "o"],
  [/Ç/g, "c"],
  [/ç/g, "c"],
];

// Python motorundaki fold_turkish ile bire bir: Türkçe katlama + küçük harf.
export function foldTürkçe(metin: string): string {
  if (!metin) return "";
  let s = metin;
  for (const [re, rep] of TR_ESLESME) s = s.replace(re, rep);
  return s.toLowerCase().trim();
}

function normalize(metin: string): string {
  return foldTürkçe(metin).replace(/\s+/g, " ").trim();
}

type Db = import("better-sqlite3").Database;

let dbÖrnek: Db | null = null;
function dbAç(): Db {
  if (dbÖrnek) return dbÖrnek;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const Database = require("better-sqlite3");
  const y = new Database(DB_YOLU, { fileMustExist: true }) as Db;
  y.pragma("journal_mode = WAL");
  y.pragma("busy_timeout = 4000");
  dbÖrnek = y;
  return y;
}

export type HafizaKayit = {
  id: number;
  tur: string;
  kategori: string;
  icerik: string;
  keywords: string;
  importance: number;
  confidence: number;
  status: string;
  created_at: string;
  is_temporary: number;
};

const SEÇİM = `id, memory_type AS tur, category AS kategori, content AS icerik,
  keywords, importance, confidence, status, created_at, is_temporary`;

// Arama terimlerini FTS5 güvenli sorguya çevir (tırnaklı OR birleşimi).
function ftsSorgu(sorgu: string): string | null {
  const kelimeler = foldTürkçe(sorgu)
    .split(/[^a-z0-9]+/)
    .filter((k) => k.length >= 2);
  if (kelimeler.length === 0) return null;
  return kelimeler.map((k) => `"${k}"`).join(" OR ");
}

export function hafizaAra(sorgu: string, limit = 12, durum = "active"): HafizaKayit[] {
  const db = dbAç();
  // geçici (test) kayıtlar normal aramalarda görünmez — terminal motoruyla aynı davranış
  const durumKosulu = (durum ? "AND m.status = ?" : "") + " AND m.is_temporary = 0";
  const fts = ftsSorgu(sorgu);
  if (fts) {
    try {
      const satirlar = db
        .prepare(
          `SELECT ${SEÇİM} FROM memory_items_fts f
           JOIN memory_items m ON m.id = f.rowid
           WHERE memory_items_fts MATCH ? ${durumKosulu}
           ORDER BY rank LIMIT ?`
        )
        .all(...(durum ? [fts, durum, limit] : [fts, limit])) as HafizaKayit[];
      if (satirlar.length > 0) return satirlar;
    } catch {
      /* geçersiz sorgu — LIKE'a düş */
    }
  }
  // yedek: kelime bazlı LIKE
  const kelimeler = foldTürkçe(sorgu)
    .split(/\s+/)
    .filter((k) => k.length >= 3)
    .slice(0, 4);
  if (kelimeler.length === 0) return [];
  const kosullar = kelimeler.map(() => "normalized_content LIKE ?").join(" AND ");
  const durumSql = (durum ? "AND status = ?" : "") + " AND is_temporary = 0";
  return db
    .prepare(
      `SELECT ${SEÇİM} FROM memory_items
       WHERE ${kosullar} ${durumSql}
       ORDER BY updated_at DESC LIMIT ?`
    )
    .all(...kelimeler.map((k) => `%${k}%`), ...(durum ? [durum] : []), limit) as HafizaKayit[];
}

export function hafizaEkle(bilgi: {
  icerik: string;
  tur?: string;
  kategori?: string;
  anahtarKelimeler?: string;
  oturum?: string;
  gecici?: boolean; // test/tanılama kaydı: normal aramalarda görünmez
}): { id: number; yeni: boolean } {
  const db = dbAç();
  const icerik = bilgi.icerik.trim();
  if (!icerik) throw new Error("Boş hafıza kaydı eklenemez");
  const norm = normalize(icerik);

  // tekrar kontrolü: aynı içerik zaten active ise dokunma
  const mevcut = db
    .prepare("SELECT id FROM memory_items WHERE normalized_content = ? AND status = 'active'")
    .get(norm) as { id: number } | undefined;
  if (mevcut) return { id: mevcut.id, yeni: false };

  const now = new Date().toISOString();
  const tur = ["semantic", "episodic", "procedural", "relational"].includes(bilgi.tur ?? "")
    ? bilgi.tur!
    : "semantic";
  const gecici = Boolean(bilgi.gecici);
  const cur = db
    .prepare(
      `INSERT INTO memory_items(
        memory_type, category, content, normalized_content,
        keywords, aliases, contextual_description,
        importance, confidence, source_session_id, source_message_id,
        status, valid_from, valid_until, created_at, updated_at, is_temporary
      ) VALUES (?, ?, ?, ?, ?, '', '', ?, ?, ?, NULL, 'active', ?, '', ?, ?, ?)`
    )
    .run(
      tur,
      bilgi.kategori?.trim() || (gecici ? "test" : "genel"),
      icerik,
      norm,
      bilgi.anahtarKelimeler?.trim() ?? (gecici ? "test, gecici" : ""),
      gecici ? 0.3 : 0.7,
      gecici ? 0.5 : 0.9,
      bilgi.oturum ?? "web-konsol",
      now,
      now,
      now,
      gecici ? 1 : 0
    );
  const id = Number(cur.lastInsertRowid);
  db.prepare(
    `INSERT INTO memory_items_fts(memory_id, folded_text, folded_keywords, folded_aliases, folded_context)
     VALUES (?, ?, ?, '', '')`
  ).run(id, foldTürkçe(icerik), foldTürkçe(bilgi.anahtarKelimeler ?? ""));
  return { id, yeni: true };
}

export function hafizaArsivle(id: number): boolean {
  const db = dbAç();
  const now = new Date().toISOString();
  const cur = db
    .prepare("UPDATE memory_items SET status = 'archived', updated_at = ? WHERE id = ? AND status = 'active'")
    .run(now, id);
  return cur.changes > 0;
}

export function hafizaListele(filtreler: {
  tur?: string;
  kategori?: string;
  durum?: string; // boş = tümü
  limit?: number;
}): HafizaKayit[] {
  const db = dbAç();
  const durum = filtreler.durum ?? "";
  const durumKosul = durum ? "AND status = ?" : "";
  return db
    .prepare(
      `SELECT ${SEÇİM} FROM memory_items
       WHERE (? = '' OR memory_type = ?) AND (? = '' OR category = ?) ${durumKosul}
       ORDER BY updated_at DESC LIMIT ?`
    )
    .all(
      filtreler.tur ?? "",
      filtreler.tur ?? "",
      filtreler.kategori ?? "",
      ...(durum ? [durum] : []),
      filtreler.limit ?? 200
    ) as HafizaKayit[];
}

export function hafizaOzet() {
  const db = dbAç();
  const sayim = (t: string) =>
    (db.prepare("SELECT COUNT(*) n FROM memory_items WHERE memory_type = ?").get(t) as { n: number }).n;
  return {
    toplam: (db.prepare("SELECT COUNT(*) n FROM memory_items").get() as { n: number }).n,
    semantic: sayim("semantic"),
    episodic: sayim("episodic"),
    procedural: sayim("procedural"),
  };
}

// Motorun tam durumu: aktif/arşiv/çelişki sayıları, tür dağılımı, son kayıtlar
export function hafizaDurum() {
  const db = dbAç();
  const durumSayim = (d: string) =>
    (db.prepare("SELECT COUNT(*) n FROM memory_items WHERE status = ?").get(d) as { n: number }).n;
  const ozet = hafizaOzet();
  const son = db
    .prepare(
      `SELECT id, substr(content,1,80) AS icerik, memory_type AS tur, status, updated_at
       FROM memory_items ORDER BY updated_at DESC LIMIT 5`
    )
    .all();
  return { ...ozet, aktif: durumSayim("active"), arsiv: durumSayim("archived"), celiski: durumSayim("conflicted"), superseded: durumSayim("superseded"), son_kayitlar: son };
}

// Sorguya göre kaynaklı, zaman damgalı bağlam bloğu (terminal hafiza_baglam eşdeğeri)
export function hafizaBaglam(sorgu: string, limit = 8): string {
  const kayitlar = hafizaAra(sorgu, limit);
  if (kayitlar.length === 0) return "(bağlamda eşleşen kayıt yok)";
  return kayitlar
    .map(
      (k) =>
        `- [${k.tur}/${k.kategori}] ${k.icerik} (${k.created_at.slice(0, 10)}, #${k.id})`
    )
    .join("\n");
}

// Konuşma metninden model destekli çıkarım: bilgi kümesini JSON olarak döndürür.
export async function hafizaKonsolideEdilecekBulgular(
  metin: string,
  model: string
): Promise<{ icerik: string; tur: string; kategori: string; anahtarKelimeler: string }[]> {
  const istek = {
    model,
    stream: false,
    temperature: 0.2,
    max_tokens: 1200,
    messages: [
      {
        role: "system",
        content:
          "Sen bir bilgi çıkarım motorusun. Verilen konuşma metninden KALICI hafızaya değer yeni bilgi, tercih, karar veya yöntem çıkar. Her madde tek cümle, Türkçe, kendi başına anlaşılır olsun. Yalnızca JSON dizi döndür: [{\"icerik\":\"...\",\"tur\":\"semantic|procedural|episodic\",\"kategori\":\"...\",\"anahtar_kelimeler\":\"virüllü\"}]. Geçici/şüpheli/tekrar niteliğinde hiçbir şey ekleme. Çıkarılacak bir şey yoksa boş dizi [].",
      },
      { role: "user", content: metin.slice(0, 12000) },
    ],
  };
  const yanit = await fetch(`${LLAMA_URL}/v1/chat/completions`, {
    method: "POST",
    headers: await llamaHeaders(),
    body: JSON.stringify(istek),
  });
  if (!yanit.ok) throw new Error(`llama-server HTTP ${yanit.status}`);
  const j = (await yanit.json()) as { choices?: { message?: { content?: string } }[] };
  const ham = j.choices?.[0]?.message?.content ?? "";
  // JSON bloğunu ayıkla (kod çiti içinde gelebilir)
  const eslesme = ham.match(/\[[\s\S]*\]/);
  if (!eslesme) return [];
  try {
    const dizi = JSON.parse(eslesme[0]) as unknown[];
    return dizi
      .filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null)
      .filter((x) => typeof x.icerik === "string" && String(x.icerik).trim().length > 5)
      .map((x) => ({
        icerik: String(x.icerik),
        tur: ["semantic", "procedural", "episodic"].includes(String(x.tur)) ? String(x.tur) : "semantic",
        kategori: typeof x.kategori === "string" ? String(x.kategori) : "genel",
        anahtarKelimeler: typeof x.anahtar_kelimeler === "string" ? String(x.anahtar_kelimeler) : "",
      }));
  } catch {
    return [];
  }
}