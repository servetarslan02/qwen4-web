import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { JARVIS_MEMORY_DB, JARVIS_MEMORY_BACKUPS_DIR } from "../../../../lib/paths";

const KAYNAK = JARVIS_MEMORY_DB;
const HEDEF_KLASOR = JARVIS_MEMORY_BACKUPS_DIR;

// Hafıza veritabanının anlık kopyasını yedekler klasörüne alır.
export async function POST() {
  try {
    await fs.access(KAYNAK);
    await fs.mkdir(HEDEF_KLASOR, { recursive: true });
    const damga = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    const hedef = path.join(HEDEF_KLASOR, `jarvis-memory-${damga}.db`);
    await fs.copyFile(KAYNAK, hedef);
    const ist = (await fs.stat(hedef)).size;
    return NextResponse.json({ tamam: true, dosya: path.basename(hedef), boyut: ist });
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}