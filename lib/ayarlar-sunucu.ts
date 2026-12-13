import { promises as fs } from "fs";
import path from "path";
import { AKSANLAR, EFORLAR, MODEL_LISTESI, VARSAYILANLAR, type Ayarlar } from "./ayarlar";

// ——— Sunucu tarafı: ayarlar.json okuma/yazma ———

const DOSYA = path.join(process.cwd(), "ayarlar.json");

export async function ayarlariOku(): Promise<Ayarlar> {
  try {
    const ham = await fs.readFile(DOSYA, "utf8");
    const gelen = JSON.parse(ham) as Partial<Ayarlar>;
    return sinirla({ ...VARSAYILANLAR, ...gelen });
  } catch {
    return { ...VARSAYILANLAR };
  }
}

export async function ayarlariYaz(a: Partial<Ayarlar>): Promise<Ayarlar> {
  const mevcut = await ayarlariOku();
  const yeni = sinirla({ ...mevcut, ...a });
  await fs.writeFile(DOSYA, JSON.stringify(yeni, null, 2), "utf8");
  return yeni;
}

function sinirla(a: Ayarlar): Ayarlar {
  const yeni = { ...a };
  yeni.sicaklik = Math.min(2, Math.max(0, Number(yeni.sicaklik) || 0));
  yeni.topP = Math.min(1, Math.max(0, Number(yeni.topP) || 0.95));
  yeni.maxTokens = Math.min(32768, Math.max(128, Math.round(Number(yeni.maxTokens) || 2048)));
  yeni.saglikAraligi = Math.min(300, Math.max(5, Math.round(Number(yeni.saglikAraligi) || 30)));
  if (!["kucuk", "orta", "buyuk"].includes(yeni.yaziBoyutu)) yeni.yaziBoyutu = "orta";
  const aksanGecerli = AKSANLAR.some(
    (x) => x.deger.toLowerCase() === String(yeni.aksan).toLowerCase()
  );
  if (!aksanGecerli) yeni.aksan = VARSAYILANLAR.aksan;
  const modelGecerli = MODEL_LISTESI.some((m) => m.id === yeni.model);
  if (!modelGecerli) yeni.model = VARSAYILANLAR.model;
  if (!EFORLAR.some((e) => e.deger === yeni.efor)) yeni.efor = VARSAYILANLAR.efor;
  if (yeni.tema !== "acik" && yeni.tema !== "koyu") yeni.tema = "koyu";
  return yeni;
}