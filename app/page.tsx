"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Cpu,
  FolderSearch,
  Bot,
  History,
  ScrollText,
  Sparkles,
  Square,
  Trash2,
  Wrench,
} from "lucide-react";
import { MesajIcerik } from "../components/MesajIcerik";
import { ModelSecici } from "../components/ModelSecici";
import { DusunceBlogu } from "../components/DusunceBlogu";
import type { Ayarlar, Efor } from "../lib/ayarlar";
import {
  sohbetGetir,
  sohbetKaydet,
  sohbetleriListele,
  yeniId,
  sohbetDegilmeDinleyici,
  gecmisMesajCevir,
} from "../lib/sohbet-depo";

type Mesaj = {
  rol: "user" | "assistant";
  icerik: string;
  hata?: boolean;
  dusunce?: string; // akıl yürütme içeriği (reasoning_content)
};

// llama-server bazı sürümlerde düşünmeyi delta.reasoning_content yerine
// içeriğin içine <think>…</think> etiketiyle gömer; ikinide destekle.
function thinkAyir(ham: string): { dusunce: string; icerik: string } {
  const eslesme = /<think>/i.test(ham);
  if (!eslesme) return { dusunce: "", icerik: ham };
  const dusunce = ham
    .replace(/<\/think>/gi, "")
    .replace(/<think>/gi, "")
    .trim();
  const icerik = ham.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "").trim();
  return { dusunce, icerik };
}

const oneriler = [
  {
    ikon: Cpu,
    baslik: "Model durumunu özetle",
    metin: "18081'deki llama-server durumunu ve yüklü model varyantlarını özetler misin?",
  },
  {
    ikon: History,
    baslik: "Geçmiş oturumlar",
    metin: "Geçmiş sayfanda ne görünüyor? En son oturumların başlıklarını anlat.",
  },
  {
    ikon: ScrollText,
    baslik: "Bugünkü faaliyet",
    metin: "Bugün hangi araçlar kaç kez kullanıldı? Kısa bir özet çıkar.",
  },
  {
    ikon: FolderSearch,
    baslik: "Hafızamda ne var?",
    metin: "Hafıza sayfamdaki kayıtların türlerine göre dağılımını anlatır mısın?",
  },
];

export default function Sohbet() {
  const [mesajlar, setMesajlar] = useState<Mesaj[]>([]);
  const [oturumId, setOturumId] = useState<string | null>(null);
  const yuklendiRef = useRef(false);
  const [girdi, setGirdi] = useState("");
  const [akis, setAkis] = useState(false);
  const [baglanti, setBaglanti] = useState<"bilinmiyor" | "hazir" | "kapali">("bilinmiyor");
  const [kopyalandi, setKopyalandi] = useState<number | null>(null);
  const [asagida, setAsagida] = useState(false);
  const kutuRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const iptalRef = useRef<AbortController | null>(null);

  const enAlt = useCallback((yumu = true) => {
    requestAnimationFrame(() => {
      const k = kutuRef.current;
      if (!k) return;
      k.scrollTo({ top: k.scrollHeight, behavior: yumu ? "smooth" : "auto" });
    });
  }, []);

  // ——— kalıcılık: ?oturum=<id> ile geçmişten devam, yoksa son web sohbeti ———
  useEffect(() => {
    if (yuklendiRef.current) return;
    yuklendiRef.current = true;
    (async () => {
      // 1) Geçmiş sayfasından gelen derin bağlantı: /?oturum=<terminal-id>
      const urlId = new URLSearchParams(window.location.search).get("oturum");
      if (urlId) {
        try {
          const r = await fetch(`/api/gecmis/${encodeURIComponent(urlId)}`, { cache: "no-store" });
          const j = await r.json();
          if (!j.hata) {
            const ceviri = gecmisMesajCevir(j.kayitlar ?? []);
            const id = "w" + urlId.slice(0, 12);
            setOturumId(id);
            setMesajlar(ceviri);
            sohbetKaydet({
              id,
              baslik: j.oturum?.title || "Devam edilen oturum",
              mesajlar: ceviri,
              guncelleme: Date.now(),
              kaynak: "gecmis",
            });
            localStorage.setItem("jarvis-web-etkin", id);
            window.history.replaceState(null, "", "/");
            return;
          }
        } catch {
          /* geçmiş okunamadı — normal akışa düş */
        }
      }
      // 2) Panel "Yeni sohbet" ile açtıysa temiz başla
      const yeniParam = new URLSearchParams(window.location.search).get("yeni");
      if (yeniParam) {
        localStorage.removeItem("jarvis-web-etkin");
        window.history.replaceState(null, "", "/");
        textareaRef.current?.focus();
        return;
      }
      // 3) Son aktif web sohbeti
      const etkin = localStorage.getItem("jarvis-web-etkin");
      if (etkin) {
        const kayit = sohbetGetir(etkin);
        if (kayit) {
          setOturumId(kayit.id);
          setMesajlar(kayit.mesajlar);
        }
      }
    })();
  }, []);

  // ——— mesajlar değişince depola (debounce'li) ———
  useEffect(() => {
    if (!oturumId || mesajlar.length === 0) return;
    const t = setTimeout(() => {
      const ilkKullanici = mesajlar.find((m) => m.rol === "user");
      sohbetKaydet({
        id: oturumId,
        baslik: ilkKullanici
          ? ilkKullanici.icerik.replace(/\s+/g, " ").slice(0, 60)
          : "Yeni sohbet",
        mesajlar,
        guncelleme: Date.now(),
        kaynak: "web",
      });
      localStorage.setItem("jarvis-web-etkin", oturumId);
    }, 600);
    return () => clearTimeout(t);
  }, [mesajlar, oturumId]);

  // sohbet listesi değişimlerini dinle (sidebar/geçmiş sayfası senkron kalsın)
  useEffect(() => sohbetDegilmeDinleyici(() => {}), []);

  // ayarlar (sıcaklık, token, sistem mesajı, sağlık aralığı)
  const [ayarlar, setAyarlar] = useState<Ayarlar | null>(null);
  useEffect(() => {
    fetch("/api/ayarlar", { cache: "no-store" })
      .then((r) => r.json())
      .then((a: Ayarlar) => setAyarlar(a))
      .catch(() => {});
  }, []);

  // model çubuğundan yapılan anlık değişiklikler (kalıcılaştırılır, Ayarlar sayfasıyla paylaşılır)
  function ayarGuncelle(p: Partial<Ayarlar>) {
    if (!ayarlar) return;
    const yeni = { ...ayarlar, ...p };
    setAyarlar(yeni);
    fetch("/api/ayarlar", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    }).catch(() => {});
  }

  function eforDegistir(e: Efor) {
    ayarGuncelle({ efor: e });
  }

  function modelSec(id: string) {
    ayarGuncelle({ model: id });
  }

  // sağlık kontrolü — aralık ayarlardan gelir
  useEffect(() => {
    let iptal = false;
    async function kontrol() {
      try {
        const r = await fetch("/api/saglik", { cache: "no-store" });
        if (!iptal) setBaglanti(r.ok ? "hazir" : "kapali");
      } catch {
        if (!iptal) setBaglanti("kapali");
      }
    }
    kontrol();
    const t = setInterval(kontrol, Math.max(5, ayarlar?.saglikAraligi ?? 30) * 1000);
    return () => {
      iptal = true;
      clearInterval(t);
    };
  }, [ayarlar?.saglikAraligi]);

  // textarea otomatik büyüt
  useEffect(() => {
    const t = textareaRef.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = Math.min(t.scrollHeight, 220) + "px";
  }, [girdi]);

  function kaydirmaBilgisi() {
    const k = kutuRef.current;
    if (!k) return;
    setAsagida(k.scrollHeight - k.scrollTop - k.clientHeight > 120);
  }

  function mesajKopyala(i: number, metin: string) {
    navigator.clipboard.writeText(metin).catch(() => {});
    setKopyalandi(i);
    setTimeout(() => setKopyalandi(null), 1600);
  }

  function durdur() {
    iptalRef.current?.abort();
  }

  async function gonder(metinGiris?: string) {
    const metin = (metinGiris ?? girdi).trim();
    if (!metin || akis) return;
    if (metinGiris) setGirdi("");
    else setGirdi("");

    if (!oturumId) setOturumId(yeniId());
    const yeni: Mesaj[] = [...mesajlar, { rol: "user", icerik: metin }];
    setMesajlar([...yeni, { rol: "assistant", icerik: "" }]);
    setAkis(true);
    enAlt(false);

    const denetleyici = new AbortController();
    iptalRef.current = denetleyici;
    let birikim = "";
    let dusunceBirikim = "";

    try {
      const yanit = await fetch("/api/sohbet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: denetleyici.signal,
        body: JSON.stringify({
          model: ayarlar?.model ?? "qwen4-iq4",
          ...(ayarlar && ayarlar.efor !== "auto"
            ? { reasoning_effort: ayarlar.efor }
            : {}),
          stream: ayarlar?.akis ?? true,
          aracKullanim: ayarlar?.araclar ?? true,
          ajanModu: ayarlar?.ajanModu ?? false,
          temperature: ayarlar?.sicaklik ?? 0.7,
          top_p: ayarlar?.topP ?? 0.95,
          max_tokens: ayarlar?.maxTokens ?? 2048,
          messages: [
            {
              role: "system",
              content:
                ayarlar?.sistemMesaji ??
                "Sen Jarvis'sin: kullanıcının yerel Windows asistanı. Türkçe, kısa ve net konuşursun. Gerekirse markdown kullan.",
            },
            ...yeni.map((m) => ({ role: m.rol, content: m.icerik })),
          ],
        }),
      });
      if (!yanit.ok || !yanit.body) {
        let mesaj = `HTTP ${yanit.status}`;
        try {
          const j = await yanit.json();
          if (j?.mesaj) mesaj = j.mesaj;
        } catch { /* gövde yok */ }
        throw new Error(mesaj);
      }
      setBaglanti("hazir");

      const okuyucu = yanit.body.getReader();
      const decoder = new TextDecoder();
      let tampon = "";
      while (true) {
        const { done, value } = await okuyucu.read();
        if (done) break;
        tampon += decoder.decode(value, { stream: true });
        const parcalar = tampon.split("\n");
        tampon = parcalar.pop() ?? "";
        for (const satir of parcalar) {
          if (!satir.startsWith("data: ")) continue;
          const veri = satir.slice(6).trim();
          if (veri === "[DONE]") continue;
          try {
            const json = JSON.parse(veri);
            const delta = json.choices?.[0]?.delta;
            const dusunce = delta?.reasoning_content ?? delta?.reasoning;
            if (dusunce) {
              dusunceBirikim += String(dusunce);
              const dAnlik = dusunceBirikim;
              const iAnlik = birikim;
              setMesajlar((mevcut) => {
                const kopya = [...mevcut];
                kopya[kopya.length - 1] = { rol: "assistant", icerik: iAnlik, dusunce: dAnlik };
                return kopya;
              });
              enAlt(false);
            }
            const icerikParca = delta?.content;
            if (icerikParca) {
              birikim += icerikParca;
              const ayir = thinkAyir(birikim);
              if (ayir.dusunce) dusunceBirikim = ayir.dusunce;
              const birikimAnlik = ayir.icerik;
              const dAnlik = dusunceBirikim;
              setMesajlar((mevcut) => {
                const kopya = [...mevcut];
                kopya[kopya.length - 1] = {
                  rol: "assistant",
                  icerik: birikimAnlik,
                  dusunce: dAnlik || undefined,
                };
                return kopya;
              });
              enAlt(false);
            }
          } catch {
            /* parçalı json — yut */
          }
        }
      }
      // akış bitti: boş kaldıysa bilgi ver
      setMesajlar((mevcut) => {
        const kopya = [...mevcut];
        const son = kopya[kopya.length - 1];
        if (son && son.rol === "assistant" && !son.icerik) {
          kopya[kopya.length - 1] = {
            rol: "assistant",
            icerik: son.dusunce
              ? "Model yalnızca akıl yürütme üretip içerik dönemedi. Eforu düşürüp yeniden deneyebilirsin."
              : "Model boş yanıt döndü. Modeli yeniden başlatmayı deneyebilirsin.",
            dusunce: son.dusunce,
          };
        }
        return kopya;
      });
    } catch (e) {
      if (denetleyici.signal.aborted) {
        if (!birikim) {
          setMesajlar((mevcut) => {
            const kopya = [...mevcut];
            kopya[kopya.length - 1] = { rol: "assistant", icerik: "", hata: true };
            return kopya.filter((m) => m.icerik || !m.hata);
          });
        }
      } else {
        setBaglanti("kapali");
        setMesajlar((mevcut) => {
          const kopya = [...mevcut];
          kopya[kopya.length - 1] = {
            rol: "assistant",
            icerik:
              birikim ||
              `**Bağlantı kurulamadı:** llama-server'a ulaşılamadı (127.0.0.1:18081).\n\nMasaüstündeki **Qwen4-35B** kısayoluyla modeli başlatıp tekrar dene.\n\n\`Hata: ${e instanceof Error ? e.message : String(e)}\``,
            hata: true,
          };
          return kopya;
        });
      }
    } finally {
      iptalRef.current = null;
      setAkis(false);
      enAlt();
    }
  }

  function yeniSohbet() {
    iptalRef.current?.abort();
    setMesajlar([]);
    setOturumId(null);
    localStorage.removeItem("jarvis-web-etkin");
    setGirdi("");
    textareaRef.current?.focus();
  }

  const bos = mesajlar.length === 0;

  return (
    <div className="relative flex h-full flex-col">
      {/* akış */}
      <div ref={kutuRef} onScroll={kaydirmaBilgisi} className="relative z-10 flex-1 overflow-y-auto">
        {bos ? (
          /* ——— karşılama ——— */
          <div className="mx-auto flex h-full max-w-[760px] flex-col items-center justify-center px-4 pb-16">
            <div className="animate-buyu relative">
              {/* halka parıltısı */}
              <span
                className="absolute -inset-3 rounded-[28px] bg-gradient-to-br from-aksiyon/25 via-transparent to-bilgi/20 blur-xl animate-nefes"
                aria-hidden
              />
              <span className="relative mx-auto mb-6 grid size-16 place-items-center rounded-[22px] bg-gradient-to-br from-aksiyon via-emerald-500 to-teal-600 text-black shadow-2xl shadow-emerald-500/30">
                <Sparkles size={28} strokeWidth={2.2} className="animate-parilti" />
                <span className="absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/25" />
              </span>
            </div>
            <h1
              className="animate-fade-up text-center text-[30px] font-bold tracking-tight"
              style={{ animationDelay: "90ms" }}
            >
              Nasıl yardımcı olabilirim?
            </h1>
            <p
              className="animate-fade-up mt-2 text-center text-sm text-ikincil"
              style={{ animationDelay: "160ms" }}
            >
              Jarvis-Qwen4 yerel konsolu — sohbet, hafıza, faaliyet ve sistem takibi.
            </p>

            <div className="mt-9 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
              {oneriler.map(({ ikon: Ikon, baslik, metin }, i) => (
                <button
                  key={baslik}
                  onClick={() => gonder(metin)}
                  className="dokun animate-fade-up group cam rounded-2xl p-4 text-left hover:border-[var(--color-cizgi-kalem)] hover:bg-kart2/80"
                  style={{ animationDelay: `${240 + i * 70}ms` }}
                >
                  <div className="mb-1.5 flex items-center gap-2.5">
                    <span className="grid size-7 place-items-center rounded-xl bg-aksiyon/10 text-aksiyon transition-transform duration-300 group-hover:scale-110">
                      <Ikon size={14} />
                    </span>
                    <span className="text-[13px] font-medium">{baslik}</span>
                  </div>
                  <p className="text-[12px] leading-snug text-ikincil">{metin}</p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* ——— mesaj listesi ——— */
          <div className="mx-auto flex max-w-[760px] flex-col gap-6 px-4 py-8">
            {mesajlar.map((m, i) =>
              m.rol === "user" ? (
                <div key={i} className="flex animate-buyu justify-end">
                  <div className="group relative max-w-[85%]">
                    <div
                      className="rounded-3xl rounded-br-lg border border-[var(--color-cizgi)] bg-kart2 px-4.5 py-3 leading-relaxed whitespace-pre-wrap shadow-[var(--shadow-parmak)]"
                      style={{ fontSize: "var(--yazi-mesaj, 14px)" }}
                    >
                      {m.icerik}
                    </div>
                    <button
                      onClick={() => mesajKopyala(i, m.icerik)}
                      className="absolute -left-8 top-1/2 hidden -translate-y-1/2 rounded-md p-1.5 text-soluk transition-colors hover:bg-kart hover:text-metin group-hover:block"
                      title="Kopyala"
                    >
                      {kopyalandi === i ? <Check size={13} className="text-aksiyon" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>
              ) : (
                <div key={i} className="group flex animate-buyu gap-3">
                  <span
                    className={
                      "mt-0.5 grid size-7 shrink-0 place-items-center rounded-xl text-black shadow-lg " +
                      (m.hata
                        ? "bg-gradient-to-br from-hata to-red-600 shadow-red-500/20"
                        : "bg-gradient-to-br from-aksiyon to-emerald-600 shadow-emerald-500/25")
                    }
                  >
                    <Sparkles size={13} strokeWidth={2.5} />
                  </span>
                  <div className="min-w-0 flex-1" style={{ fontSize: "var(--yazi-mesaj, 14px)" }}>
                    {m.dusunce && (
                      <DusunceBlogu icerik={m.dusunce} akis={akis && i === mesajlar.length - 1} />
                    )}
                    {m.icerik ? (
                      <MesajIcerik icerik={m.icerik} />
                    ) : akis ? (
                      /* yazıyor göstergesi */
                      <div className="flex items-center gap-1.5 pt-1.5">
                        <span className="yaziyor-nokta size-1.5 rounded-full bg-aksiyon" />
                        <span className="yaziyor-nokta size-1.5 rounded-full bg-aksiyon" />
                        <span className="yaziyor-nokta size-1.5 rounded-full bg-aksiyon" />
                      </div>
                    ) : null}
                    {m.icerik && akis && i === mesajlar.length - 1 && (
                      <span className="imlec" />
                    )}
                    {m.icerik && !akis && (
                      <div className="mt-1.5 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          onClick={() => mesajKopyala(i, m.icerik)}
                          className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-soluk transition-colors hover:bg-kart hover:text-metin"
                          title="Yanıtı kopyala"
                        >
                          {kopyalandi === i ? (
                            <Check size={12} className="text-aksiyon" />
                          ) : (
                            <Copy size={12} />
                          )}
                          {kopyalandi === i ? "Kopyalandı" : "Kopyala"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
            <div className="h-2" />
          </div>
        )}
      </div>

      {/* aşağı kaydır */}
      {asagida && !bos && (
        <button
          onClick={() => enAlt()}
          className="dokun cam absolute bottom-34 left-1/2 z-20 grid size-10 -translate-x-1/2 place-items-center rounded-full text-ikincil shadow-yukselt animate-buyu hover:text-metin"
          title="En alta in"
        >
          <ArrowDown size={16} />
        </button>
      )}

      {/* composer — solid zemin, mesajlar arkadan sızmez */}
      <div className="relative z-10 shrink-0 border-t border-[var(--color-cizgi)] bg-zemin px-4 pb-4 pt-3">
        <div className="mx-auto max-w-[760px]">
          {/* model çubuğu — ChatGPT tarzı */}
          <div className="mb-2 flex justify-center">
            <ModelSecici
              model={ayarlar?.model ?? "qwen4-iq4"}
              efor={ayarlar?.efor ?? "auto"}
              baglanti={baglanti}
              onModelSec={modelSec}
              onEforDegistir={eforDegistir}
            />
          </div>
          <div className="cam relative flex items-center gap-1.5 rounded-3xl p-2 shadow-kart transition-all duration-300 focus-within:border-[color-mix(in_srgb,var(--color-aksiyon)_40%,transparent)] focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-aksiyon)_12%,transparent)]">
            {/* üst kenar parıltısı */}
            <span
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
              aria-hidden
            />
            <textarea
              ref={textareaRef}
              value={girdi}
              onChange={(e) => setGirdi(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  gonder();
                }
              }}
              rows={1}
              placeholder="Jarvis'e yaz…  (Enter gönder · Shift+Enter yeni satır)"
              className="m-0 block max-h-[220px] min-h-10 flex-1 resize-none self-center border-0 bg-transparent px-0 py-2 text-left text-[14px] leading-6 placeholder:text-soluk focus:outline-none focus:ring-0"
            />
            {akis ? (
              <button
                onClick={durdur}
                className="dokun grid size-10 shrink-0 place-items-center rounded-2xl bg-kart2 text-metin ring-1 ring-inset ring-white/10 hover:bg-white/10"
                title="Durdur"
              >
                <Square size={14} fill="currentColor" />
              </button>
            ) : (
              <button
                onClick={() => gonder()}
                disabled={!girdi.trim()}
                className="dokun grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aksiyon to-emerald-600 text-black shadow-lg shadow-emerald-500/30 transition-all disabled:opacity-25 disabled:saturate-0 hover:brightness-110"
                title="Gönder"
              >
                <ArrowUp size={17} strokeWidth={2.5} />
              </button>
            )}
          </div>
          <div className="mt-2.5 flex items-center justify-between px-1">
            <span className="flex items-center gap-1.5 text-[11px] text-soluk">
              <span
                className={
                  "size-1.5 rounded-full " +
                  (baglanti === "hazir"
                    ? "bg-aksiyon animate-nefes"
                    : baglanti === "kapali"
                      ? "bg-hata"
                      : "bg-soluk animate-nabiz")
                }
              />
              {baglanti === "kapali"
                ? "Model kapalı — Qwen4-35B kısayoluyla başlat"
                : baglanti === "hazir"
                  ? "Yerel model · 18081"
                  : "Model durumu kontrol ediliyor…"}
              <button
                onClick={() => ayarGuncelle({ araclar: !(ayarlar?.araclar ?? true) })}
                className={
                  "ml-2 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] transition-colors " +
                  (ayarlar?.araclar ?? true)
                    ? "bg-aksiyon/10 text-aksiyon ring-1 ring-inset ring-aksiyon/25"
                    : "text-soluk hover:bg-kart hover:text-metin"
                }
                title={
                  (ayarlar?.araclar ?? true)
                    ? "Jarvis araçları açık: hafıza arama/kayıt, PowerShell, dosya okuma. Kapatmak için tıkla."
                    : "Jarvis araçları kapalı. Açmak için tıkla."
                }
              >
                <Wrench size={11} />
                Araçlar {(ayarlar?.araclar ?? true) ? "açık" : "kapalı"}
              </button>
              <button
                onClick={() => ayarGuncelle({ ajanModu: !(ayarlar?.ajanModu ?? false) })}
                className={
                  "ml-1 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] transition-colors " +
                  (ayarlar?.ajanModu ?? false)
                    ? "bg-bilgi/10 text-bilgi ring-1 ring-inset ring-bilgi/25"
                    : "text-soluk hover:bg-kart hover:text-metin"
                }
                title={
                  (ayarlar?.ajanModu ?? false)
                    ? "Ajan modu açık: istek docker-agent köprüsüne (9090) gider; terminal Jarvis'in tüm araç/beceri zinciriyle çalışır. Kapatmak için tıkla."
                    : "Ajan modu kapalı. Açınca tam araç zinciri için docker-agent serve chat (9090) gerekir."
                }
              >
                <Bot size={11} />
                Ajan {(ayarlar?.ajanModu ?? false) ? "açık" : "kapalı"}
              </button>
            </span>
            {!bos && (
              <button
                onClick={yeniSohbet}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-soluk transition-colors hover:bg-kart hover:text-metin"
                title="Yeni sohbet"
              >
                <Trash2 size={12} />
                Temizle
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}