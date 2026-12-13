// ——— Jarvis web konsolu ayarları (istemci-güvenli çekirdek) ———
// Sunucu tarafı okuma/yazma lib/ayarlar-sunucu.ts içinde.

export type YaziBoyutu = "kucuk" | "orta" | "buyuk";

export type Efor = "auto" | "low" | "medium" | "high" | "none";

export type Ayarlar = {
  // sohbet & model
  model: string; // 18081 model kimliği (ör. qwen4-iq4)
  efor: Efor; // istek bazlı reasoning_effort (auto = model preset'i)
  sicaklik: number; // temperature (0–2)
  topP: number; // nucleus sampling (0–1)
  maxTokens: number; // yanıt başına üst sınır
  sistemMesaji: string;
  akis: boolean; // SSE streaming
  araclar: boolean; // Jarvis araç katmanı (hafıza, powershell, dosya)
  ajanModu: boolean; // docker-agent köprüsü (9090): tam araç/beceri zinciri
  // görünüm
  aksan: string; // vurgu rengi (hex)
  yaziBoyutu: YaziBoyutu;
  kodSarma: boolean; // kod bloklarında satır sarma
  tema?: "koyu" | "acik";
  // sistem
  saglikAraligi: number; // sağlık kontrolü aralığı (saniye)
};

export const VARSAYILANLAR: Ayarlar = {
  model: "qwen4-iq4",
  efor: "auto",
  sicaklik: 0.7,
  topP: 0.95,
  maxTokens: 2048,
  sistemMesaji:
    "Sen Jarvis'sin: kullanıcının yerel Windows asistanı. Türkçe, kısa ve net konuşursun. Gerekirse markdown kullan.",
  akis: true,
  araclar: true,
  ajanModu: false,
  aksan: "#34d399",
  yaziBoyutu: "orta",
  kodSarma: false,
  tema: "koyu",
  saglikAraligi: 30,
};

// 18081 router preset'leri. modeller.ini'de qwen4-iq4-med ve qwen4-iq4-low aynı
// Swift dosyasını yükler; tek model olarak listelenir (düzeltme: mükerrer satır yok).
export const MODEL_LISTESI: { id: string; ad: string; alt: string; not: string }[] = [
  {
    id: "qwen4-iq4",
    ad: "Qwen4 35B",
    alt: "IQ4_XS · ana model",
    not: "En kaliteli yanıt — varsayılan",
  },
  {
    id: "qwen4-iq4-med",
    ad: "Swift-Qwen4 35B",
    alt: "IQ4_XS · hız preseti",
    not: "Daha hızlı yanıt; akıl yürütme derinliği efordan seçilir",
  },
  {
    id: "qwen4-iq1",
    ad: "Qwen4 35B",
    alt: "IQ1_M · en küçük",
    not: "En düşük bellek kullanımı, kalite düşer",
  },
];

export const EFORLAR: { deger: Efor; ad: string }[] = [
  { deger: "auto", ad: "Otomatik (modele göre)" },
  { deger: "none", ad: "Kapalı" },
  { deger: "low", ad: "Düşük" },
  { deger: "medium", ad: "Orta" },
  { deger: "high", ad: "Yüksek" },
];

export const AKSANLAR = [
  { ad: "Zümrüt", deger: "#34d399", koyu: "#10b981" },
  { ad: "Mavi", deger: "#60a5fa", koyu: "#3b82f6" },
  { ad: "Menekşe", deger: "#a78bfa", koyu: "#8b5cf6" },
  { ad: "Kehribar", deger: "#fbbf24", koyu: "#f59e0b" },
  { ad: "Gül", deger: "#fb7185", koyu: "#f43f5e" },
];

// görünüm ayarlarını anında uygula (istemci tarafı)
export function gorunumuUygula(a: Ayarlar) {
  const root = document.documentElement;
  const secili = AKSANLAR.find((x) => x.deger.toLowerCase() === a.aksan.toLowerCase());
  root.style.setProperty("--color-aksiyon", secili?.deger ?? VARSAYILANLAR.aksan);
  root.style.setProperty("--color-aksiyon-koyu", secili?.koyu ?? VARSAYILANLAR.aksan);
  const px = { kucuk: "13px", orta: "14px", buyuk: "16px" }[a.yaziBoyutu];
  root.style.setProperty("--yazi-mesaj", px);
  root.dataset.kodSarma = a.kodSarma ? "acik" : "kapali";
  root.dataset.tema = a.tema === "acik" ? "acik" : "koyu";
}