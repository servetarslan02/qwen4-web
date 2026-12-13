"use client";

import { useEffect, useRef, useState } from "react";
import {
  Cpu,
  Palette,
  Server,
  RotateCcw,
  Save,
  Check,
  DatabaseBackup,
  HardDrive,
} from "lucide-react";
import { Bolum, Satir, Anahtar, Kaydirici, Segment, RenkSwatch } from "../../components/ayarlar";
import {
  AKSANLAR,
  VARSAYILANLAR,
  gorunumuUygula,
  type Ayarlar,
} from "../../lib/ayarlar";

export default function AyarlarPage() {
  const [ayarlar, setAyarlar] = useState<Ayarlar | null>(null);
  const [taslak, setTaslak] = useState<Ayarlar | null>(null);
  const [kaydedildi, setKaydedildi] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [yedekDurum, setYedekDurum] = useState<"bos" | "alıniyo" | "tamam" | "hata">("bos");
  const [yedekBilgi, setYedekBilgi] = useState("");
  const [modelDurum, setModelDurum] = useState<"kontrol" | "hazir" | "kapali">("kontrol");
  const kaydetZamanı = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ilk yükleme
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/ayarlar", { cache: "no-store" });
        const a = (await r.json()) as Ayarlar;
        setAyarlar(a);
        setTaslak(a);
        gorunumuUygula(a);
      } catch {
        setHata("Ayarlar okunamadı.");
      }
    })();
    (async () => {
      try {
        const r = await fetch("/api/saglik", { cache: "no-store" });
        setModelDurum(r.ok ? "hazir" : "kapali");
      } catch {
        setModelDurum("kapali");
      }
    })();
  }, []);

  function degistir<K extends keyof Ayarlar>(anahtar: K, deger: Ayarlar[K]) {
    setTaslak((t) => {
      if (!t) return t;
      const yeni = { ...t, [anahtar]: deger };
      // görünüm ayarları anında canlı uygula
      if (anahtar === "aksan" || anahtar === "yaziBoyutu" || anahtar === "kodSarma" || anahtar === "tema") {
        gorunumuUygula(yeni);
      }
      return yeni;
    });
    setKaydedildi(false);
  }

  async function kaydet() {
    if (!taslak) return;
    setHata(null);
    try {
      const r = await fetch("/api/ayarlar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(taslak),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const yeni = (await r.json()) as Ayarlar;
      setAyarlar(yeni);
      setTaslak(yeni);
      setKaydedildi(true);
      if (kaydetZamanı.current) clearTimeout(kaydetZamanı.current);
      kaydetZamanı.current = setTimeout(() => setKaydedildi(false), 2500);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Kaydedilemedi.");
    }
  }

  function sifirla() {
    setTaslak({ ...VARSAYILANLAR });
    gorunumuUygula({ ...VARSAYILANLAR });
    setKaydedildi(false);
  }

  async function yedekAl() {
    setYedekDurum("alıniyo");
    setYedekBilgi("");
    try {
      const r = await fetch("/api/ayarlar/yedek", { method: "POST" });
      const j = await r.json();
      if (!r.ok || j.hata) throw new Error(j.mesaj ?? "Yedek alınamadı");
      setYedekDurum("tamam");
      setYedekBilgi(`${j.dosya} · ${(j.boyut / 1024 / 1024).toFixed(1)} MB`);
    } catch (e) {
      setYedekDurum("hata");
      setYedekBilgi(e instanceof Error ? e.message : "Hata");
    }
  }

  if (!ayarlar || !taslak) {
    return (
      <div className="grid h-full place-items-center text-ikincil">
        <div className="flex items-center gap-2 text-[13px]">
          <span className="yaziyor-nokta size-1.5 rounded-full bg-aksiyon" />
          Ayarlar yükleniyor…
        </div>
      </div>
    );
  }

  const degisti = JSON.stringify(taslak) !== JSON.stringify(ayarlar);

  return (
    <div className="relative flex h-full flex-col">
      {/* ambient ışık küreleri */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div
          className="ışık-küre ışık-küre-a size-[460px] -right-40 -top-32 animate-suruksu"
          style={{ animationDuration: "19s" }}
        />
        <div
          className="ışık-küre ışık-küre-b size-[380px] -left-32 bottom-10 animate-suruksu"
          style={{ animationDelay: "-7s", animationDuration: "23s" }}
        />
      </div>
      <div className="relative z-10 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[720px] px-4 py-8 sm:px-6">
          {/* başlık */}
          <header className="mb-6 animate-fade-up">
            <h1 className="text-xl font-semibold tracking-tight">Ayarlar</h1>
            <p className="mt-1 text-[13px] text-ikincil">
              Tüm tercihler bu makinede saklanır — <span className="font-mono text-[12px]">ayarlar.json</span>
            </p>
          </header>

          {hata && (
            <div className="mb-4 animate-fade-in rounded-xl border border-[var(--color-hata)]/30 bg-[var(--color-hata)]/10 px-4 py-3 text-[13px] text-[var(--color-hata)]">
              {hata}
            </div>
          )}

          <div className="flex flex-col gap-4">
            {/* ——— Sohbet & Model ——— */}
            <Bolum
              ikon={Cpu}
              baslik="Sohbet Parametreleri"
              aciklama="llama-server'a gönderilen istek parametreleri"
              sira={0}
              cocuk={
                <>
                  <Satir
                    baslik="Sıcaklık (temperature)"
                    ipucu="Yüksek değer daha yaratıcı, düşük değer daha tutarlı yanıtlar verir."
                    cocuk={
                      <Kaydirici
                        deger={taslak.sicaklik}
                        min={0}
                        max={2}
                        adim={0.05}
                        degistir={(v) => degistir("sicaklik", v)}
                      />
                    }
                  />
                  <Satir
                    baslik="Top-p (nucleus)"
                    ipucu="Aday token havuzunun kapsamı; genellikle sabit bırakılır."
                    cocuk={
                      <Kaydirici
                        deger={taslak.topP}
                        min={0}
                        max={1}
                        adim={0.01}
                        degistir={(v) => degistir("topP", v)}
                      />
                    }
                  />
                  <Satir
                    baslik="Maks. yanıt token"
                    ipucu="Tek bir yanıtın alabileceği en yüksek token sayısı."
                    cocuk={
                      <input
                        type="number"
                        min={128}
                        max={32768}
                        step={128}
                        value={taslak.maxTokens}
                        onChange={(e) => degistir("maxTokens", Number(e.target.value))}
                        className="w-28 rounded-lg border border-[var(--color-cizgi)] bg-kart px-3 py-1.5 text-right font-mono text-[13px] outline-none focus:border-[var(--color-aksiyon)]"
                      />
                    }
                  />
                  <Satir
                    baslik="Akışlı yanıt (streaming)"
                    ipucu="Yanıt parça parça aksın; kapalıyken tek seferde gelir."
                    cocuk={
                      <Anahtar
                        acik={taslak.akis}
                        degistir={(v) => degistir("akis", v)}
                        etiket="Akışlı yanıt"
                      />
                    }
                  />
                  <Satir
                    baslik="Sistem mesajı"
                    ipucu="Her sohbetin başında modele verilen rol tanımı."
                    dikey
                    cocuk={
                      <textarea
                        value={taslak.sistemMesaji}
                        onChange={(e) => degistir("sistemMesaji", e.target.value)}
                        rows={3}
                        className="mt-2 w-full resize-y rounded-xl border border-[var(--color-cizgi)] bg-kart px-3 py-2.5 text-[13px] leading-relaxed outline-none focus:border-[var(--color-aksiyon)]"
                      />
                    }
                  />
                </>
              }
            />

            {/* ——— Görünüm ——— */}
            <Bolum
              ikon={Palette}
              baslik="Görünüm"
              aciklama="Arayüz hissiyatı; değişiklikler anında uygulanır"
              sira={1}
              cocuk={
                <>
                  <Satir
                    baslik="Aksan rengi"
                    ipucu="Vurgu düğmeleri, rozetler ve odak halkalarında kullanılır."
                    cocuk={
                      <div className="flex gap-2">
                        {AKSANLAR.map((r) => (
                          <RenkSwatch
                            key={r.deger}
                            ad={r.ad}
                            renk={r.deger}
                            secili={taslak.aksan.toLowerCase() === r.deger.toLowerCase()}
                            sec={() => degistir("aksan", r.deger)}
                          />
                        ))}
                      </div>
                    }
                  />
                  <Satir
                    baslik="Mesaj yazı boyutu"
                    cocuk={
                      <Segment
                        secili={taslak.yaziBoyutu}
                        secenekler={[
                          { deger: "kucuk" as const, ad: "Küçük" },
                          { deger: "orta" as const, ad: "Orta" },
                          { deger: "buyuk" as const, ad: "Büyük" },
                        ]}
                        degistir={(v) => degistir("yaziBoyutu", v)}
                      />
                    }
                  />
                  <Satir
                    baslik="Kod bloklarında satır sarma"
                    ipucu="Uzun kod satırları kaydırmak yerine alt satıra sarılır."
                    cocuk={
                      <Anahtar
                        acik={taslak.kodSarma}
                        degistir={(v) => degistir("kodSarma", v)}
                        etiket="Kod satır sarma"
                      />
                    }
                  />
                  <Satir
                    baslik="Tema"
                    ipucu="Koyu tema gece kullanımı için; açık tema gündüz aydınlık görünüm için."
                    cocuk={
                      <Segment
                        secili={taslak.tema === "acik" ? "acik" : "koyu"}
                        secenekler={[
                          { deger: "koyu" as const, ad: "Koyu" },
                          { deger: "acik" as const, ad: "Açık" },
                        ]}
                        degistir={(v) => degistir("tema", v)}
                      />
                    }
                  />
                </>
              }
            />

            {/* ——— Sistem & Veri ——— */}
            <Bolum
              ikon={Server}
              baslik="Sistem & Veri"
              aciklama="Yerel sunucu durumu ve hafıza yedeği"
              sira={2}
              cocuk={
                <>
                  <Satir
                    baslik="Model sunucusu"
                    ipucu="127.0.0.1:18081 — masaüstündeki Qwen4-35B kısayoluyla başlatılır."
                    cocuk={
                      <span
                        className={
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium " +
                          (modelDurum === "hazir"
                            ? "bg-aksiyon/10 text-aksiyon"
                            : modelDurum === "kapali"
                              ? "bg-[var(--color-hata)]/10 text-[var(--color-hata)]"
                              : "bg-kart2 text-soluk")
                        }
                      >
                        <span
                          className={
                            "size-1.5 rounded-full " +
                            (modelDurum === "hazir"
                              ? "bg-aksiyon"
                              : modelDurum === "kapali"
                                ? "bg-[var(--color-hata)]"
                                : "bg-soluk animate-nabiz")
                          }
                        />
                        {modelDurum === "hazir" ? "Hazır" : modelDurum === "kapali" ? "Kapalı" : "Kontrol…"}
                      </span>
                    }
                  />
                  <Satir
                    baslik="Sağlık kontrol aralığı"
                    ipucu="Kenar çubuğundaki model rozetinin tazelenme sıklığı."
                    cocuk={
                      <Kaydirici
                        deger={taslak.saglikAraligi}
                        min={5}
                        max={120}
                        adim={5}
                        birim=" sn"
                        degistir={(v) => degistir("saglikAraligi", v)}
                      />
                    }
                  />
                  <Satir
                    baslik="Hafıza yedeği"
                    ipucu="jarvis-memory.db dosyasının anlık kopyasını yedekler klasörüne alır."
                    cocuk={
                      <div className="flex items-center gap-3">
                        {yedekDurum === "tamam" && (
                          <span className="flex items-center gap-1 text-[12px] text-aksiyon">
                            <Check size={13} /> {yedekBilgi}
                          </span>
                        )}
                        {yedekDurum === "hata" && (
                          <span className="text-[12px] text-[var(--color-hata)]">{yedekBilgi}</span>
                        )}
                        <button
                          onClick={yedekAl}
                          disabled={yedekDurum === "alıniyo"}
                          className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-cizgi-kalem)] bg-kart px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-kart2 disabled:opacity-50"
                        >
                          {yedekDurum === "alıniyo" ? (
                            <span className="yaziyor-nokta size-1.5 rounded-full bg-aksiyon" />
                          ) : (
                            <DatabaseBackup size={13} />
                          )}
                          Yedeği al
                        </button>
                      </div>
                    }
                  />
                  <Satir
                    baslik="Veritabanı konumu"
                    cocuk={
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-soluk">
                        <HardDrive size={12} />
                        Jarvis-Memory\veri\jarvis-memory.db
                      </span>
                    }
                  />
                </>
              }
            />
          </div>

          <div className="h-6" />
        </div>
      </div>

      {/* ——— kaydet çubuğu — iOS yüzen cam çubuk ——— */}
      <div className="relative z-10 px-4 pb-4 pt-2 sm:px-6">
        <div className="cam mx-auto flex max-w-[720px] items-center justify-between gap-3 rounded-2xl px-4 py-2.5 shadow-yukselt">
          <span
            className={
              "flex items-center gap-1.5 text-[12px] transition-all duration-300 " +
              (kaydedildi ? "text-aksiyon" : degisti ? "text-amber" : "text-soluk")
            }
          >
            {kaydedildi ? (
              <>
                <span className="grid size-4 place-items-center rounded-full bg-aksiyon/20">
                  <Check size={10} className="text-aksiyon" />
                </span>
                Kaydedildi — tüm sayfalarda etkili
              </>
            ) : degisti ? (
              <>
                <span className="size-1.5 animate-nabiz rounded-full bg-amber" />
                Kaydedilmemiş değişiklikler var
              </>
            ) : (
              "Tüm ayarlar güncel"
            )}
          </span>
          <div className="flex gap-2">
            <button
              onClick={sifirla}
              className="dokun inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-cizgi)] px-3 py-1.5 text-[12px] font-medium text-ikincil hover:bg-kart hover:text-metin"
            >
              <RotateCcw size={12} /> Varsayılana dön
            </button>
            <button
              onClick={kaydet}
              disabled={!degisti || kaydedildi}
              className="dokun inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-aksiyon to-emerald-600 px-4 py-1.5 text-[12px] font-semibold text-black shadow-lg shadow-emerald-500/25 transition-all hover:brightness-110 disabled:opacity-30 disabled:shadow-none"
            >
              <Save size={12} /> Kaydet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}