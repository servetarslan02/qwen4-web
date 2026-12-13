import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { JARVIS_SCRATCH_DIR } from "../../../lib/paths";

// /api/projeler lists projects beneath the configurable scratch directory (read-only).
type Proje = {
  ad: string;
  yol: string;
  git: boolean;
  ogeSayisi: number;
  boyutMb: number;
  guncelleme: string;
  not: string | null;
};

const KOK = JARVIS_SCRATCH_DIR;
const ONEM = ["package.json", "pyproject.toml", "Cargo.toml", "next.config", "requirements.txt", "README"];

function notAra(dizin: string): string | null {
  // ilk seviyede 300 satırlık README varsa kısa not olarak döndür
  try {
    for (const ad of fs.readdirSync(dizin)) {
      if (/^readme/i.test(ad) && /\.(md|txt)$/i.test(ad)) {
        const ham = fs.readFileSync(path.join(dizin, ad), "utf8");
        const ilk = ham
          .split(/\r?\n/)
          .filter((l) => l.trim() && !l.startsWith("#!"))
          .slice(0, 2)
          .join(" ")
          .slice(0, 140);
        if (ilk) return ilk;
      }
    }
  } catch {
    /* yok */
  }
  return null;
}

export async function GET() {
  try {
    const klasorler = fs.readdirSync(KOK, { withFileTypes: true }).filter((d) => d.isDirectory());
    const projeler: Proje[] = [];
    for (const k of klasorler) {
      const yol = path.join(KOK, k.name);
      const altlar = fs.readdirSync(yol);
      const onemli = altlar.filter((a) => ONEM.some((m) => a.startsWith(m))).length;
      // boyut: node_modules/target hariç hızlı tahmin (yalnız 1. seviye + kritik dizinler)
      let boyut = 0;
      try {
        const istisna = new Set(["node_modules", "target", ".git", ".next", "__pycache__", ".venv", "dist"]);
        for (const a of altlar) {
          const p = path.join(yol, a);
          if (istisna.has(a)) continue;
          const st = fs.statSync(p);
          boyut += st.isDirectory() ? 2 : st.size; // dizinler için sabit pay
        }
        boyut = Math.round((boyut / 1048576) * 10) / 10;
      } catch {
        /* okunamadı */
      }
      projeler.push({
        ad: k.name,
        yol,
        git: fs.existsSync(path.join(yol, ".git")),
        ogeSayisi: onemli,
        boyutMb: boyut,
        guncelleme: fs.statSync(yol).mtime.toISOString().slice(0, 10),
        not: notAra(yol),
      });
    }
    projeler.sort((a, b) => (a.guncelleme < b.guncelleme ? 1 : -1));
    return NextResponse.json({ projeler });
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}