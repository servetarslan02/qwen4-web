// Anahtarsız web erişimi: DuckDuckGo arama + sayfa metin okuma.
// Terminal agent'ın search/fetch_content eşdeğeri.

const ZAMAN_ASIMI = 20000;

export type AramaSonucu = { baslik: string; baglanti: string; ozet: string };

// DuckDuckGo HTML uç noktası (API anahtarı gerektirmez)
export async function webAra(sorgu: string, limit = 6): Promise<AramaSonucu[]> {
  const yanit = await fetch("https://html.duckduckgo.com/html/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Jarvis/1.0",
    },
    body: "q=" + encodeURIComponent(sorgu),
    signal: AbortSignal.timeout(ZAMAN_ASIMI),
  });
  if (!yanit.ok) throw new Error(`arama HTTP ${yanit.status}`);
  const html = await yanit.text();

  const sonuclar: AramaSonucu[] = [];
  const blokRegex = /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]{0,2000}?<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>/g;
  let eslesme: RegExpExecArray | null;
  while ((eslesme = blokRegex.exec(html)) !== null && sonuclar.length < limit) {
    const baglanti = cozBaglanti(eslesme[1]);
    const baslik = etiketTemizle(eslesme[2]);
    const ozet = etiketTemizle(eslesme[3]);
    if (baglanti) sonuclar.push({ baslik, baglanti, ozet });
  }
  return sonuclar;
}

// //duckduckgo.com/y.js yönlendirmesini gerçek adrese çevir
function cozBaglanti(ham: string): string | null {
  try {
    const dekod = decodeURIComponent(ham.replace(/&amp;/g, "&"));
    const u = new URL(dekod.startsWith("//") ? "https:" + dekod : dekod);
    if (u.hostname.includes("duckduckgo.com")) {
      const yol = u.searchParams.get("uddg");
      return yol ? decodeURIComponent(yol) : null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

function etiketTemizle(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function sayfaOku(baglanti: string, maksKarakter = 10000): Promise<string> {
  const u = new URL(baglanti);
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("yalnızca http/https");
  const yanit = await fetch(baglanti, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Jarvis/1.0",
      Accept: "text/html,application/xhtml+xml,text/plain",
    },
    signal: AbortSignal.timeout(ZAMAN_ASIMI),
  });
  if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
  const tip = yanit.headers.get("content-type") ?? "";
  const ham = await yanit.text();
  if (!tip.includes("html") && !tip.includes("plain") && !tip.includes("xml")) {
    return `(içerik türü: ${tip || "bilinmiyor"}, okunacak metin yok — ${ham.length} bayt)`;
  }
  const metin = etiketTemizle(
    ham
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
      .replace(/<header[\s\S]*?<\/header>/gi, " ")
      .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
  );
  if (metin.length > maksKarakter) return metin.slice(0, maksKarakter) + `\n…(kesildi, toplam ${metin.length} karakter)`;
  return metin || "(sayfa metni çıkarılamadı)";
}