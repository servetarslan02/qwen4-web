import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { JARVIS_LOG_DIR } from "../../../lib/paths";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const adet = Math.min(Number(searchParams.get("adet") ?? 100), 500);
    const ajan = searchParams.get("ajan") ?? "";
    const sadeceHata = searchParams.get("hata") === "1";

    const logDir = JARVIS_LOG_DIR;
    const bugun = new Date();
    const dosya = path.join(
      logDir,
      `denetim-${bugun.getFullYear()}-${String(bugun.getMonth() + 1).padStart(2, "0")}.jsonl`
    );
    if (!fs.existsSync(dosya)) {
      return NextResponse.json({ olaylar: [] });
    }
    // dosyadan sondan oku (son 2 MB)
    const boyut = fs.statSync(dosya).size;
    const okuma = Math.min(boyut, 2 * 1024 * 1024);
    const buf = Buffer.alloc(okuma);
    const fd = fs.openSync(dosya, "r");
    fs.readSync(fd, buf, 0, okuma, boyut - okuma);
    fs.closeSync(fd);
    const satirlar = buf
      .toString("utf8")
      .split("\n")
      .filter((s) => s.trim());

    type Olay = Record<string, unknown> & {
      zaman?: string;
      olay?: string;
      ajan?: string;
      arac?: string;
    };
    let olaylar: Olay[] = [];
    for (const s of satirlar) {
      try {
        olaylar.push(JSON.parse(s));
      } catch {
        /* bozuk satır — yut */
      }
    }
    if (ajan) olaylar = olaylar.filter((o) => o.ajan === ajan);
    if (sadeceHata)
      olaylar = olaylar.filter(
        (o) =>
          String(o.olay ?? "").includes("error") ||
          String(o.arac ?? "").includes("error") ||
          JSON.stringify(o).includes('"error"')
      );
    return NextResponse.json({ olaylar: olaylar.slice(-adet).reverse() });
  } catch (e) {
    return NextResponse.json(
      { hata: true, mesaj: e instanceof Error ? e.message : String(e) },
      { status: 500 }
    );
  }
}