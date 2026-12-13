import { NextResponse } from "next/server";
import fs from "fs";
import { LLAMA_URL, JARVIS_LOG_DIR, JARVIS_MEMORY_BACKUPS_DIR, JARVIS_SESSION_DB } from "../../../lib/paths";
import { llamaHeaders } from "../../../lib/llama";

export async function GET() {
  const sonuc: Record<string, unknown> = {};

  // 1) llama-server sagligi (18081)
  try {
    const t = Date.now();
    const r = await fetch(`${LLAMA_URL}/health`, { cache: "no-store" });
    const modelBilgi: {
      ayakta: boolean;
      yanitMs: number;
      detay?: Record<string, unknown>;
    } = { ayakta: r.ok, yanitMs: Date.now() - t };
    try {
      modelBilgi.detay = (await r.json()) as Record<string, unknown>;
    } catch {
      /* govde yok */
    }
    sonuc.model = modelBilgi;
  } catch (e) {
    sonuc.model = { ayakta: false, hata: e instanceof Error ? e.message : String(e) };
  }

  // 2) yuklu modeller
  try {
    const r = await fetch(`${LLAMA_URL}/v1/models`, {
      cache: "no-store",
      headers: await llamaHeaders(),
    });
    const j = await r.json();
    sonuc.modeller = j.data?.map((m: { id: string }) => m.id) ?? [];
  } catch {
    sonuc.modeller = [];
  }

  // 3) hafiza yedekleri
  try {
    const yedekDir = JARVIS_MEMORY_BACKUPS_DIR;
    if (fs.existsSync(yedekDir)) {
      sonuc.yedekler = fs
        .readdirSync(yedekDir)
        .filter((d) => d.endsWith(".db"))
        .map((d) => {
          const st = fs.statSync(`${yedekDir}/${d}`);
          return { ad: d, tarih: st.mtime.toISOString(), mb: +(st.size / 1048576).toFixed(1) };
        })
        .sort((a, b) => (a.tarih < b.tarih ? 1 : -1))
        .slice(0, 5);
    }
  } catch {
    sonuc.yedekler = [];
  }

  // 4) token/tuketim istatistikleri (session.db; created_at ISO metin)
  try {
    const Database = (await import("better-sqlite3")).default;
    const dbPath = JARVIS_SESSION_DB;
    if (fs.existsSync(dbPath)) {
      const db = new Database(dbPath, { readonly: true, fileMustExist: true });
      const onceki = (gun: number) =>
        new Date(Date.now() - gun * 86400000).toISOString().slice(0, 19);
      const ozet = (kosul: string, ...arg: string[]) =>
        db
          .prepare(
            `SELECT COUNT(*) AS oturum,
                    COALESCE(SUM(input_tokens),0) AS girdi,
                    COALESCE(SUM(output_tokens),0) AS cikti
             FROM sessions ${kosul}`
          )
          .get(...arg) as { oturum: number; girdi: number; cikti: number };
      const toplam = ozet("");
      const son7gun = ozet("WHERE created_at >= ?", onceki(7));
      const sonAy = ozet("WHERE created_at >= ?", onceki(30));
      db.close();
      sonuc.tuketim = { ...toplam, son7gun, sonAy };
    }
  } catch {
    /* session.db yok */
  }

  // 5) son log satirlari (llama-server varsa)
  try {
    const logYol = `${JARVIS_LOG_DIR}/llama-server.out.log`;
    if (fs.existsSync(logYol)) {
      const boyut = fs.statSync(logYol).size;
      const okunan = Math.min(boyut, 64 * 1024);
      const buf = Buffer.alloc(okunan);
      const fd = fs.openSync(logYol, "r");
      fs.readSync(fd, buf, 0, okunan, boyut - okunan);
      fs.closeSync(fd);
      sonuc.log = buf
        .toString("utf8")
        .split("\n")
        .filter(Boolean)
        .slice(-40);
    }
  } catch {
    /* yok */
  }

  return NextResponse.json(sonuc);
}