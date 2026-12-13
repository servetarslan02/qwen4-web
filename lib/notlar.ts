// Access Jarvis markdown notes, optionally configured via JARVIS_NOTES_DIR.
import { promises as fs } from "fs";
import os from "os";
import path from "path";

const NOTLAR = process.env.JARVIS_NOTES_DIR
  ? path.resolve(process.env.JARVIS_NOTES_DIR)
  : path.join(os.homedir(), ".gemini", "antigravity", "scratch", "Jarvis-Qwen4", "notlar");

const GUVENLI_AD = /^[0-9A-Za-zçğıöşüÇĞİÖŞÜ _().-]+$/;

function kontrol(ad: string): string {
  const temiz = ad.trim();
  if (!temiz) throw new Error("dosya adı boş");
  if (!GUVENLI_AD.test(temiz)) throw new Error("dosya adı geçersiz karakter içeriyor");
  if (temiz.includes("..")) throw new Error("geçersiz yol");
  const yol = path.join(NOTLAR, temiz.endsWith(".md") ? temiz : temiz + ".md");
  if (!yol.toLowerCase().startsWith(NOTLAR.toLowerCase() + "\\")) throw new Error("yol dışına çıkılamaz");
  return yol;
}

export async function notListele(): Promise<{ ad: string; boyut: number; tarih: string }[]> {
  try {
    const dosyalar = await fs.readdir(NOTLAR);
    const sonuc: { ad: string; boyut: number; tarih: string }[] = [];
    for (const ad of dosyalar) {
      if (!ad.toLowerCase().endsWith(".md")) continue;
      const st = await fs.stat(path.join(NOTLAR, ad));
      sonuc.push({ ad, boyut: st.size, tarih: st.mtime.toISOString().slice(0, 10) });
    }
    return sonuc.sort((a, b) => (a.tarih < b.tarih ? 1 : -1));
  } catch {
    return [];
  }
}

export async function notOku(ad: string): Promise<string> {
  const yol = kontrol(ad);
  const ham = await fs.readFile(yol, "utf8");
  if (ham.length > 20000) return ham.slice(0, 20000) + `\n…(kesildi, ${ham.length} karakter)`;
  return ham;
}

export async function notYaz(ad: string, icerik: string, ekleme = false): Promise<string> {
  const yol = kontrol(ad);
  if (ekleme) {
    try {
      const mevcut = await fs.readFile(yol, "utf8");
      await fs.writeFile(yol, mevcut.trimEnd() + "\n\n" + icerik.trim() + "\n", "utf8");
      return `Not eklendi: ${path.basename(yol)}`;
    } catch {
      // yoksa alta düş
    }
  }
  await fs.mkdir(NOTLAR, { recursive: true });
  await fs.writeFile(yol, icerik.trim() + "\n", "utf8");
  return `Not yazıldı: ${path.basename(yol)} (${Buffer.byteLength(icerik)} bayt)`;
}