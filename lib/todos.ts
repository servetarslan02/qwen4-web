// Web konsolu yapılacaklar listesi — dosya tabanlı, kalıcı.
// Terminal Jarvis'teki create_todos/update_todos eşdeğeri.

import { promises as fs } from "fs";
import path from "path";

const DOSYA = path.join(
  "C:\\Users\\serve\\.gemini\\antigravity\\scratch\\Jarvis-Qwen4\\veri",
  "web-todos.json"
);

export type Todo = {
  id: string;
  aciklama: string;
  durum: "bekliyor" | "yapiliyor" | "tamam";
  olusturma: string;
  guncelleme: string;
};

async function oku(): Promise<Todo[]> {
  try {
    const ham = await fs.readFile(DOSYA, "utf8");
    const j = JSON.parse(ham) as Todo[];
    return Array.isArray(j) ? j : [];
  } catch {
    return [];
  }
}

async function yaz(liste: Todo[]) {
  await fs.mkdir(path.dirname(DOSYA), { recursive: true });
  await fs.writeFile(DOSYA, JSON.stringify(liste, null, 2), "utf8");
}

function yeniId(): string {
  return Math.random().toString(36).slice(2, 8);
}

export async function todoListele(): Promise<Todo[]> {
  return oku();
}

export async function todoOlustur(aciklamalar: string[]): Promise<Todo[]> {
  const liste = await oku();
  const now = new Date().toISOString();
  const eklenen: Todo[] = [];
  for (const a of aciklamalar) {
    const metin = String(a).trim();
    if (!metin) continue;
    const t: Todo = {
      id: yeniId(),
      aciklama: metin,
      durum: "bekliyor",
      olusturma: now,
      guncelleme: now,
    };
    liste.push(t);
    eklenen.push(t);
  }
  await yaz(liste);
  return eklenen;
}

export async function todoGuncelle(id: string, durum: Todo["durum"]): Promise<boolean> {
  const liste = await oku();
  const t = liste.find((x) => x.id === id);
  if (!t) return false;
  t.durum = durum;
  t.guncelleme = new Date().toISOString();
  await yaz(liste);
  return true;
}

export async function todoSil(id: string): Promise<boolean> {
  const liste = await oku();
  const kalan = liste.filter((x) => x.id !== id);
  if (kalan.length === liste.length) return false;
  await yaz(kalan);
  return true;
}

export function todoMetni(liste: Todo[]): string {
  if (liste.length === 0) return "(yapılacaklar listesi boş)";
  const ikon = { bekliyor: "[ ]", yapiliyor: "[~]", tamam: "[x]" } as const;
  return liste.map((t) => `${ikon[t.durum]} ${t.id} — ${t.aciklama}`).join("\n");
}