"use client";

// Web sohbetlerinin tarayıcı-depolama kalıcılığı.
// session.db (terminal) ayrıdır; web sohbetleri burada yaşar.

export type KayitMesaj = {
  rol: "user" | "assistant";
  icerik: string;
  hata?: boolean;
  dusunce?: string; // akıl yürütme (reasoning) içeriği
};

export type SohbetKaydi = {
  id: string;
  baslik: string;
  mesajlar: KayitMesaj[];
  guncelleme: number; // epoch ms
  kaynak: "web" | "gecmis"; // "gecmis" = terminal oturumundan açılıp devam edilen
};

const ANAHTAR = "jarvis-web-sohbetler-v1";
const ETKIN = "jarvis-sohbet-degisti";
const SINIR = 50; // en çok tutulacak sohbet sayısı

function oku(): SohbetKaydi[] {
  if (typeof window === "undefined") return [];
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (!ham) return [];
    const j = JSON.parse(ham) as SohbetKaydi[];
    return Array.isArray(j) ? j : [];
  } catch {
    return [];
  }
}

function yaz(kayitlar: SohbetKaydi[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(kayitlar.slice(0, SINIR)));
  } catch {
    /* depolama dolu — sessizce geç */
  }
  window.dispatchEvent(new Event(ETKIN));
}

export function sohbetleriListele(): SohbetKaydi[] {
  return oku().sort((a, b) => b.guncelleme - a.guncelleme);
}

export function sohbetGetir(id: string): SohbetKaydi | null {
  return oku().find((s) => s.id === id) ?? null;
}

export function sohbetKaydet(kayit: SohbetKaydi) {
  const liste = oku().filter((s) => s.id !== kayit.id);
  liste.push(kayit);
  yaz(liste);
}

export function sohbetSil(id: string) {
  yaz(oku().filter((s) => s.id !== id));
}

export function yeniId(): string {
  return "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function sohbetAdlandir(id: string, yeniBaslik: string) {
  const liste = oku();
  const k = liste.find((s) => s.id === id);
  if (!k) return;
  k.baslik = yeniBaslik.trim().slice(0, 80) || k.baslik;
  yaz(liste);
}

export type SohbetEslesme = { sohbet: SohbetKaydi; parca: string; eslesen: number };

// Tüm web sohbetlerinde tam metin arama (küçük harf duyarsız)
export function sohbetlerdeAra(sorgu: string, limit = 12): SohbetEslesme[] {
  const q = sorgu.trim().toLocaleLowerCase("tr-TR");
  if (!q) return [];
  const sonuc: SohbetEslesme[] = [];
  for (const s of oku().sort((a, b) => b.guncelleme - a.guncelleme)) {
    let eslesen = 0;
    let parca = "";
    for (const m of s.mesajlar) {
      const i = m.icerik.toLocaleLowerCase("tr-TR").indexOf(q);
      if (i < 0) continue;
      eslesen++;
      if (!parca) {
        const bas = Math.max(0, i - 40);
        parca = (bas > 0 ? "…" : "") + m.icerik.slice(bas, i + q.length + 80).replace(/\s+/g, " ") + "…";
      }
      if (eslesen >= 3) break;
    }
    if (eslesen > 0) sonuc.push({ sohbet: s, parca, eslesen });
    if (sonuc.length >= limit) break;
  }
  return sonuc;
}

export function sohbetDegilmeDinleyici(fn: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(ETKIN, fn);
  const dinle = (e: StorageEvent) => {
    if (e.key === ANAHTAR) fn();
  };
  window.addEventListener("storage", dinle);
  return () => {
    window.removeEventListener(ETKIN, fn);
    window.removeEventListener("storage", dinle);
  };
}

// terminal oturumundaki mesajlar bu formata çevrilir (devam için)
export function gecmisMesajCevir(
  items: { item_type: string; message_json: string }[]
): KayitMesaj[] {
  const sonuc: KayitMesaj[] = [];
  for (const k of items) {
    if (k.item_type !== "message") continue;
    try {
      const m = JSON.parse(k.message_json) as { role?: string; content?: string };
      if (m.role !== "user" && m.role !== "assistant") continue;
      const icerik = typeof m.content === "string" ? m.content : "";
      if (!icerik.trim()) continue;
      sonuc.push({ rol: m.role, icerik });
    } catch {
      /* bozuk kayıt — atla */
    }
  }
  return sonuc;
}