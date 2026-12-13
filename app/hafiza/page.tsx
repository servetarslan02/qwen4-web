"use client";

import { useEffect, useState } from "react";
import {
  Brain,
  Search,
  Loader2,
  ChevronDown,
  KeyRound,
  Gauge,
  Archive,
  Plus,
} from "lucide-react";

type Kayit = {
  id: number;
  tur: string;
  kategori: string;
  icerik: string;
  keywords: string | null;
  importance: number;
  confidence: number;
  status: string;
  created_at: string;
  is_temporary: number;
};

type Ozet = { toplam: number; semantic: number; episodic: number; procedural: number };

const turRenk: Record<string, string> = {
  semantic: "bg-bilgi/10 text-bilgi border-bilgi/20",
  episodic: "bg-amber/10 text-amber border-amber/20",
  procedural: "bg-aksiyon/10 text-aksiyon border-aksiyon/20",
};

function StatKart({ etiket, deger, renk }: { etiket: string; deger: number; renk: string }) {
  return (
    <div className="rounded-xl border border-[var(--color-cizgi)] bg-kart px-4 py-3">
      <div className={"text-xl font-semibold tabular-nums " + renk}>{deger}</div>
      <div className="text-[11px] text-soluk">{etiket}</div>
    </div>
  );
}

export default function Hafiza() {
  const [kayitlar, setKayitlar] = useState<Kayit[] | null>(null);
  const [ozet, setOzet] = useState<Ozet | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [tur, setTur] = useState("");
  const [durum, setDurum] = useState("active");
  const [acik, setAcik] = useState<number | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [yenile, setYenile] = useState(0);
  // yeni kayıt formu
  const [formAcik, setFormAcik] = useState(false);
  const [fIcerik, setFIcerik] = useState("");
  const [fTur, setFTur] = useState("semantic");
  const [fKategori, setFKategori] = useState("genel");
  const [fAnahtar, setFAnahtar] = useState("");
  const [formMesaji, setFormMesaji] = useState<string | null>(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);

  useEffect(() => {
    setYukleniyor(true);
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (q) p.set("q", q);
      if (tur) p.set("tur", tur);
      if (durum) p.set("durum", durum);
      fetch(`/api/hafiza?${p}`)
        .then(async (r) => {
          const j = await r.json();
          if (j.hata) throw new Error(j.mesaj);
          setKayitlar(j.kayitlar);
          setOzet(j.ozet);
        })
        .catch((e) => setHata(e instanceof Error ? e.message : String(e)))
        .finally(() => setYukleniyor(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q, tur, durum, yenile]);

  async function yeniKaydet() {
    if (!fIcerik.trim()) return;
    setKaydediliyor(true);
    setFormMesaji(null);
    try {
      const r = await fetch("/api/hafiza", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          icerik: fIcerik,
          tur: fTur,
          kategori: fKategori,
          anahtarKelimeler: fAnahtar,
        }),
      });
      const j = await r.json();
      if (j.hata) throw new Error(j.mesaj);
      setFormMesaji(j.mesaj);
      setFIcerik("");
      setFAnahtar("");
      setYenile((n) => n + 1);
    } catch (e) {
      setFormMesaji("Hata: " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setKaydediliyor(false);
    }
  }

  async function arsivle(id: number) {
    try {
      const r = await fetch(`/api/hafiza?id=${id}`, { method: "DELETE" });
      const j = await r.json();
      setFormMesaji(j.mesaj);
      setYenile((n) => n + 1);
    } catch {
      setFormMesaji("Arşivleme başarısız");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <header className="cam-kalın relative z-10 shrink-0 border-b border-[var(--color-cizgi)] px-5 py-4">
        <div className="mx-auto max-w-[980px]">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="mb-0.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-aksiyon">
                Jarvis Memory
              </div>
              <h1 className="text-[22px] font-bold tracking-tight">Hafıza</h1>
              <p className="text-[12.5px] text-ikincil">
                {ozet ? `${ozet.toplam} kayıtlı bilgi, tercih ve karar` : "jarvis-memory.db"}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setFormAcik(!formAcik)}
                className={
                  "flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[13px] font-medium transition-colors " +
                  (formAcik
                    ? "border-aksiyon/40 bg-aksiyon/10 text-aksiyon"
                    : "border-[var(--color-cizgi)] bg-kart text-ikincil hover:text-metin")
                }
              >
                <Plus size={13} /> Yeni kayıt
              </button>
              <select
                value={tur}
                onChange={(e) => setTur(e.target.value)}
                className="rounded-xl border border-[var(--color-cizgi)] bg-kart px-2.5 py-2 text-[13px] outline-none transition-colors focus:border-aksiyon/40"
              >
                <option value="">tüm türler</option>
                <option value="semantic">semantic</option>
                <option value="episodic">episodic</option>
                <option value="procedural">procedural</option>
              </select>
              <select
                value={durum}
                onChange={(e) => setDurum(e.target.value)}
                className="rounded-xl border border-[var(--color-cizgi)] bg-kart px-2.5 py-2 text-[13px] outline-none transition-colors focus:border-aksiyon/40"
                title="Kayıt durumu"
              >
                <option value="active">aktif</option>
                <option value="archived">arşiv</option>
                <option value="superseded">geçersiz kılınmış</option>
                <option value="">tümü</option>
              </select>
              <div className="relative">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soluk" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Hafızada ara… (FTS)"
                  className="w-60 rounded-xl border border-[var(--color-cizgi)] bg-kart py-2 pl-9 pr-3 text-[13px] outline-none transition-colors placeholder:text-soluk focus:border-aksiyon/40"
                />
              </div>
            </div>
          </div>

          {ozet && (
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <StatKart etiket="toplam" deger={ozet.toplam} renk="text-metin" />
              <StatKart etiket="semantic" deger={ozet.semantic} renk="text-bilgi" />
              <StatKart etiket="episodic" deger={ozet.episodic} renk="text-amber" />
              <StatKart etiket="procedural" deger={ozet.procedural} renk="text-aksiyon" />
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[980px] px-5 py-4">
          {formAcik && (
            <div className="mb-4 rounded-2xl border border-[var(--color-cizgi)] bg-kart p-4">
              <textarea
                value={fIcerik}
                onChange={(e) => setFIcerik(e.target.value)}
                rows={2}
                placeholder="Tek cümlelik net bilgi, tercih veya karar yaz…"
                className="w-full resize-none rounded-lg border border-[var(--color-cizgi)] bg-kart2 px-3 py-2 text-[13px] outline-none placeholder:text-soluk focus:border-[var(--color-cizgi-kalem)]"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select
                  value={fTur}
                  onChange={(e) => setFTur(e.target.value)}
                  className="rounded-lg border border-[var(--color-cizgi)] bg-kart px-2 py-1.5 text-[12px] outline-none"
                >
                  <option value="semantic">semantic (bilgi/tercih/karar)</option>
                  <option value="procedural">procedural (yöntem)</option>
                  <option value="episodic">episodic (olay)</option>
                </select>
                <input
                  value={fKategori}
                  onChange={(e) => setFKategori(e.target.value)}
                  placeholder="kategori" 
                  className="w-28 rounded-lg border border-[var(--color-cizgi)] bg-kart px-2 py-1.5 text-[12px] outline-none placeholder:text-soluk"
                />
                <input
                  value={fAnahtar}
                  onChange={(e) => setFAnahtar(e.target.value)}
                  placeholder="anahtar kelimeler (virüllü)"
                  className="w-56 rounded-lg border border-[var(--color-cizgi)] bg-kart px-2 py-1.5 text-[12px] outline-none placeholder:text-soluk"
                />
                <button
                  onClick={yeniKaydet}
                  disabled={kaydediliyor || !fIcerik.trim()}
                  className="rounded-lg bg-gradient-to-br from-aksiyon to-emerald-600 px-3 py-1.5 text-[12px] font-medium text-black transition-all disabled:opacity-30 hover:brightness-110"
                >
                  {kaydediliyor ? "Ekleniyor…" : "Kaydet"}
                </button>
                {formMesaji && <span className="text-[12px] text-ikincil">{formMesaji}</span>}
              </div>
            </div>
          )}
          {!formAcik && formMesaji && (
            <p className="mb-3 text-[12px] text-ikincil">{formMesaji}</p>
          )}
          {hata && (
            <p className="rounded-xl border border-hata/40 bg-hata/10 p-4 text-sm">Hata: {hata}</p>
          )}
          {!kayitlar && !hata && (
            <p className="flex items-center justify-center gap-2 py-24 text-sm text-soluk">
              <Loader2 size={14} className="animate-spin" /> Yükleniyor…
            </p>
          )}

          <ul className="flex flex-col gap-1.5">
            {kayitlar?.map((k) => (
              <li key={k.id} className="group/li relative">
                {k.status === "active" && (
                  <button
                    onClick={() => arsivle(k.id)}
                    title="Kaydı arşivle (silmez)"
                    className="absolute right-2 top-2 z-10 rounded-lg p-1.5 text-soluk opacity-0 transition-all hover:bg-hata/10 hover:text-hata group-hover/li:opacity-100"
                  >
                    <Archive size={13} />
                  </button>
                )}
                <button
                  onClick={() => setAcik(acik === k.id ? null : k.id)}
                  className={
                    "w-full rounded-xl border px-4 py-3 text-left transition-all " +
                    (acik === k.id
                      ? "border-[var(--color-cizgi-kalem)] bg-kart"
                      : "border-transparent hover:border-[var(--color-cizgi)] hover:bg-kart")
                  }
                >
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-mono text-soluk">#{k.id}</span>
                    <span
                      className={
                        "rounded-md border px-1.5 py-0.5 font-medium " +
                        (turRenk[k.tur] ?? "bg-kart2 text-ikincil border-[var(--color-cizgi)]")
                      }
                    >
                      {k.tur}
                    </span>
                    <span className="rounded-md bg-kart2 px-1.5 py-0.5 text-ikincil">{k.kategori}</span>
                    {k.is_temporary && (
                      <span className="rounded-md bg-amber/10 px-1.5 py-0.5 text-amber">geçici</span>
                    )}
                    {k.status !== "active" && (
                      <span className="flex items-center gap-1 rounded-md bg-soluk/10 px-1.5 py-0.5 text-soluk">
                        <Archive size={10} />
                        {k.status}
                      </span>
                    )}
                    <span className="flex items-center gap-0.5 text-amber" title={`önem: ${k.importance}`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span
                          key={i}
                          className={i < Math.round(k.importance * 5) ? "" : "opacity-20"}
                        >
                          ★
                        </span>
                      ))}
                    </span>
                    <span className="ml-auto text-soluk tabular-nums">
                      {new Date(k.created_at).toLocaleDateString("tr-TR")}
                    </span>
                    <ChevronDown
                      size={14}
                      className={
                        "text-soluk transition-transform " + (acik === k.id ? "rotate-180" : "")
                      }
                    />
                  </div>
                  <p className={"text-[13px] leading-relaxed " + (acik === k.id ? "" : "line-clamp-2")}>
                    {k.icerik}
                  </p>
                  {acik === k.id && (
                    <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[var(--color-cizgi)] pt-2.5 text-[12px] text-ikincil">
                      {k.keywords && (
                        <span className="flex items-center gap-1.5">
                          <KeyRound size={12} className="text-soluk" />
                          {k.keywords}
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <Gauge size={12} className="text-soluk" />
                        güven {Math.round(k.confidence * 100)}%
                      </span>
                    </div>
                  )}
                </button>
              </li>
            ))}
          </ul>

          {kayitlar && kayitlar.length === 0 && !hata && (
            <p className="py-20 text-center text-sm text-soluk">Eşleşen kayıt yok.</p>
          )}
          {yukleniyor && kayitlar && (
            <p className="flex items-center justify-center gap-2 py-4 text-[12px] text-soluk">
              <Loader2 size={12} className="animate-spin" /> güncelleniyor…
            </p>
          )}
        </div>
      </main>
    </div>
  );
}