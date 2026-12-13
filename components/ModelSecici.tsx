"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Brain, Check, ChevronDown, Cpu, Gauge, Loader2, Search, X } from "lucide-react";
import { EFORLAR, MODEL_LISTESI, type Efor } from "../lib/ayarlar";

type ModelDurumu = { id: string; durum: string; context: number | null; tip: string | null };

const EFOR_KISA: Record<Efor, string> = {
  auto: "Oto",
  none: "Kapalı",
  low: "Düşük",
  medium: "Orta",
  high: "Yüksek",
};

export function ModelSecici({
  model,
  efor,
  baglanti,
  onModelSec,
  onEforDegistir,
}: {
  model: string;
  efor: Efor;
  baglanti: "bilinmiyor" | "hazir" | "kapali";
  onModelSec: (id: string) => void;
  onEforDegistir: (e: Efor) => void;
}) {
  const [acik, setAcik] = useState(false);
  const [liste, setListe] = useState<ModelDurumu[]>([]);
  const [arama, setArama] = useState("");
  const [yukleniyor, setYukleniyor] = useState<string | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const sarmalRef = useRef<HTMLDivElement>(null);
  const aramaRef = useRef<HTMLInputElement>(null);
  const sayacRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const tazele = useCallback(async (): Promise<ModelDurumu[]> => {
    try {
      const r = await fetch("/api/model", { cache: "no-store" });
      const j = (await r.json()) as { modeller?: ModelDurumu[] };
      if (j.modeller) {
        setListe(j.modeller);
        return j.modeller;
      }
    } catch {
      /* sunucu kapalı */
    }
    return [];
  }, []);

  useEffect(() => {
    if (acik) {
      tazele();
      aramaRef.current?.focus();
      const t = setInterval(tazele, 4000);
      return () => clearInterval(t);
    }
    setArama("");
  }, [acik, tazele]);

  // dışarı tıklayınca / Escape ile kapat
  useEffect(() => {
    if (!acik) return;
    function disari(e: MouseEvent) {
      if (sarmalRef.current && !sarmalRef.current.contains(e.target as Node)) setAcik(false);
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") setAcik(false);
    }
    document.addEventListener("mousedown", disari);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", disari);
      document.removeEventListener("keydown", esc);
    };
  }, [acik]);

  useEffect(
    () => () => {
      if (sayacRef.current) clearInterval(sayacRef.current);
    },
    []
  );

  const secili = MODEL_LISTESI.find((m) => m.id === model);
  const durum = liste.find((m) => m.id === model);
  const yukluMi = durum?.durum === "loaded";
  const baglam = durum?.context ?? null;

  const filtreli = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase("tr-TR");
    if (!q) return MODEL_LISTESI;
    return MODEL_LISTESI.filter((m) =>
      [m.ad, m.alt, m.not, m.id].some((alan) => alan.toLocaleLowerCase("tr-TR").includes(q))
    );
  }, [arama]);

  async function sec(id: string) {
    if (id === model || yukleniyor) return;
    setHata(null);
    const mevcut = liste.find((m) => m.id === id);
    onModelSec(id);
    if (mevcut?.durum === "loaded") return;
    setYukleniyor(id);
    try {
      const r = await fetch("/api/model", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: id }),
      });
      const j = (await r.json()) as { hata?: boolean; mesaj?: string };
      if (!r.ok || j.hata) throw new Error(j.mesaj ?? `HTTP ${r.status}`);
      if (sayacRef.current) clearInterval(sayacRef.current);
      let deneme = 0;
      sayacRef.current = setInterval(async () => {
        deneme += 1;
        const yeni = await tazele();
        if (yeni.find((m) => m.id === id)?.durum === "loaded") {
          clearInterval(sayacRef.current!);
          sayacRef.current = null;
          setYukleniyor(null);
        } else if (deneme > 90) {
          clearInterval(sayacRef.current!);
          sayacRef.current = null;
          setYukleniyor(null);
          setHata("Yükleme zaman aşımına uğradı; llama-server log'una bakın.");
        }
      }, 4000);
    } catch (e) {
      setYukleniyor(null);
      setHata(e instanceof Error ? e.message : "Model yüklenemedi.");
    }
  }

  return (
    <div ref={sarmalRef} className="relative">
      {/* tetikleyici */}
      <button
        onClick={() => setAcik((a) => !a)}
        aria-haspopup="menu"
        aria-expanded={acik}
        className={
          "flex items-center gap-2 rounded-full border border-[var(--color-cizgi-kalem)] bg-kart px-3 py-1.5 text-[12px] font-medium shadow-sm transition-all duration-200 " +
          (acik
            ? "border-aksiyon/40 ring-2 ring-aksiyon/15"
            : "hover:border-[var(--color-cizgi-kalem)] hover:bg-kart2")
        }
      >
        <span className="grid size-5 place-items-center rounded-full bg-aksiyon/15 text-aksiyon">
          <Brain size={11} />
        </span>
        <span className="text-metin">{secili?.ad ?? model}</span>
        <span className="text-[10px] text-soluk">{secili?.alt.split(" · ")[0]}</span>
        {yukleniyor ? (
          <Loader2 size={12} className="animate-spin text-aksiyon" />
        ) : (
          <span
            className={
              "size-1.5 rounded-full " +
              (baglanti === "kapali"
                ? "bg-hata"
                : yukluMi && baglanti === "hazir"
                  ? "bg-aksiyon"
                  : "bg-soluk animate-nabiz")
            }
          />
        )}
        <ChevronDown
          size={13}
          className={"text-soluk transition-transform duration-300 " + (acik ? "rotate-180" : "")}
        />
      </button>

      {/* popover */}
      {acik && (
        <div
          role="menu"
          className="absolute bottom-full left-1/2 z-50 mb-2 w-[360px] -translate-x-1/2 origin-bottom animate-fade-up overflow-hidden rounded-2xl border border-[var(--color-cizgi-kalem)] bg-panel shadow-yukselt"
        >
          {/* arama */}
          <div className="flex items-center gap-2 border-b border-[var(--color-cizgi)] px-3.5 py-2.5">
            <Search size={13} className="shrink-0 text-soluk" />
            <input
              ref={aramaRef}
              value={arama}
              onChange={(e) => setArama(e.target.value)}
              placeholder="Model ara… (ad, boyut, tür)"
              className="w-full bg-transparent text-[12.5px] text-metin placeholder:text-soluk outline-none"
            />
            {arama && (
              <button
                onClick={() => setArama("")}
                className="shrink-0 text-soluk hover:text-metin"
                aria-label="Aramayı temizle"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div className="max-h-[260px] overflow-y-auto py-1">
            {filtreli.length === 0 && (
              <div className="px-4 py-6 text-center text-[12px] text-soluk">
                “{arama}” için model bulunamadı.
              </div>
            )}
            {filtreli.map((m) => {
              const d = liste.find((x) => x.id === m.id);
              const buSecili = m.id === model;
              const yuklu = d?.durum === "loaded";
              return (
                <button
                  key={m.id}
                  onClick={() => sec(m.id)}
                  data-id={m.id}
                  disabled={yukleniyor !== null && yukleniyor !== m.id}
                  className={
                    "flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors " +
                    (buSecili ? "bg-aksiyon/10" : "hover:bg-kart2")
                  }
                >
                  <span
                    className={
                      "grid size-8 shrink-0 place-items-center rounded-xl text-[10px] font-bold " +
                      (buSecili
                        ? "bg-aksiyon/20 text-aksiyon"
                        : "bg-kart2 text-soluk ring-1 ring-inset ring-[var(--color-cizgi)]")
                    }
                  >
                    {yuklu ? <Check size={13} className="text-aksiyon" /> : m.alt.split(" · ")[0]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-1.5">
                      <span className={"truncate text-[12.5px] " + (buSecili ? "font-semibold" : "")}>
                        {m.ad}
                      </span>
                      <span className="truncate text-[10.5px] text-soluk">{m.alt}</span>
                    </span>
                    <span className="block truncate text-[11px] text-soluk">{m.not}</span>
                  </span>
                  {yukleniyor === m.id ? (
                    <Loader2 size={13} className="shrink-0 animate-spin text-aksiyon" />
                  ) : buSecili ? (
                    <Check size={14} className="shrink-0 text-aksiyon" />
                  ) : yuklu ? (
                    <span className="shrink-0 rounded-full bg-aksiyon/10 px-1.5 py-0.5 text-[9.5px] font-medium text-aksiyon">
                      yüklü
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* akıl yürütme eforu */}
          <div className="border-t border-[var(--color-cizgi)] px-3.5 py-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 font-medium text-ikincil">
                <Gauge size={12} />
                Akıl yürütme derinliği
              </span>
              <span className="text-soluk">istek bazlı</span>
            </div>
            <div className="flex gap-1 rounded-xl bg-kart2 p-1">
              {EFORLAR.map((o) => (
                <button
                  key={o.deger}
                  onClick={() => onEforDegistir(o.deger)}
                  className={
                    "flex-1 rounded-lg px-1 py-1.5 text-[11px] transition-all " +
                    (efor === o.deger
                      ? "bg-panel font-semibold text-metin shadow-sm ring-1 ring-inset ring-[var(--color-cizgi-kalem)]"
                      : "text-soluk hover:text-ikincil")
                  }
                  title={o.ad}
                >
                  {EFOR_KISA[o.deger]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 border-t border-[var(--color-cizgi)] px-3.5 py-2.5 text-[11px] text-soluk">
            <Cpu size={12} />
            <span>
              Bağlam: {baglam ? baglam.toLocaleString("tr-TR") : "110.000"} token
              <span className="text-[10px]"> · modeller.ini sabiti</span>
            </span>
          </div>

          {hata && (
            <div className="border-t border-hata/30 bg-hata/5 px-3.5 py-2 text-[11px] text-hata">
              {hata}
            </div>
          )}
        </div>
      )}
    </div>
  );
}