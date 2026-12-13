"use client";

import { useEffect, useState } from "react";
import { RefreshCw, Cpu, Database, ScrollText, HardDrive, BarChart3 } from "lucide-react";
import { SayfaBasligi } from "../../components/ui";

type Sistem = {
  model?: { ayakta?: boolean; yanitMs?: number; detay?: Record<string, unknown>; hata?: string };
  modeller?: string[];
  yedekler?: { ad: string; tarih: string; mb: number }[];
  log?: string[];
  tuketim?: {
    oturum: number;
    girdi: number;
    cikti: number;
    son7gun: { oturum: number; girdi: number; cikti: number };
    sonAy: { oturum: number; girdi: number; cikti: number };
  };
};

const binlik = (n: number) => n.toLocaleString("tr-TR");

export default function SistemPage() {
  const [veri, setVeri] = useState<Sistem | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);

  async function yukle() {
    setYenileniyor(true);
    try {
      const r = await fetch("/api/sistem", { cache: "no-store" });
      setVeri(await r.json());
    } finally {
      setYenileniyor(false);
    }
  }

  useEffect(() => {
    yukle();
    const t = setInterval(yukle, 15000);
    return () => clearInterval(t);
  }, []);

  const ayakta = veri?.model?.ayakta;

  return (
    <div className="flex h-full flex-col">
      <SayfaBasligi
        ustBaslik="Denetim"
        baslik="Sistem"
        aciklama="Model sağlığı, yedekler ve log akışı"
        aksiyon={
          <button
            onClick={yukle}
            disabled={yenileniyor}
            className="flex items-center gap-2 rounded-xl border border-[var(--color-cizgi)] bg-kart px-3 py-2 text-[13px] text-ikincil transition-colors hover:border-[var(--color-cizgi-kalem)] hover:text-metin disabled:opacity-50"
          >
            <RefreshCw size={13} className={yenileniyor ? "animate-spin" : ""} />
            {yenileniyor ? "Yenileniyor" : "Yenile"}
          </button>
        }
      />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[980px] flex-col gap-4 px-5 py-5">
          <section className="grid gap-4 sm:grid-cols-2">
            {/* Model kartı */}
            <div className="rounded-3xl border border-[var(--color-cizgi)] bg-kart/80 p-4 shadow-kart backdrop-blur-sm">
              <h2 className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-soluk">
                <Cpu size={13} />
                llama-server · 127.0.0.1:18081
              </h2>
              <div className="flex items-center gap-3">
                <span className="relative flex size-3">
                  {ayakta && (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aksiyon opacity-40" />
                  )}
                  <span
                    className={
                      "relative inline-flex size-3 rounded-full " +
                      (ayakta ? "bg-aksiyon" : veri?.model ? "bg-hata" : "bg-soluk")
                    }
                  />
                </span>
                <span className="text-lg font-semibold tracking-tight">
                  {veri ? (ayakta ? "Ayakta" : "Kapalı") : "—"}
                </span>
                {veri?.model?.yanitMs !== undefined && (
                  <span className="rounded-md bg-kart2 px-2 py-0.5 text-[12px] tabular-nums text-ikincil">
                    {veri.model.yanitMs} ms
                  </span>
                )}
              </div>
              {veri?.modeller && veri.modeller.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {veri.modeller.map((m) => (
                    <span
                      key={m}
                      className="rounded-md border border-[var(--color-cizgi)] bg-kart2 px-2 py-1 font-mono text-[11px] text-ikincil"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              )}
              {!ayakta && veri?.model && (
                <p className="mt-3 rounded-lg bg-amber/10 px-3 py-2 text-[12px] text-amber">
                  Masaüstündeki <strong>Qwen4-35B</strong> kısayoluyla modeli başlatabilirsin.
                </p>
              )}
            </div>

            {/* Yedekler */}
            <div className="rounded-2xl border border-[var(--color-cizgi)] bg-kart p-4 shadow-kart">
              <h2 className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-soluk">
                <Database size={13} />
                Hafıza yedekleri
              </h2>
              {veri?.yedekler?.length ? (
                <ul className="flex flex-col gap-1.5">
                  {veri.yedekler.map((y) => (
                    <li
                      key={y.ad}
                      className="flex items-center justify-between rounded-lg bg-kart2 px-3 py-2 text-[12px]"
                    >
                      <span className="flex items-center gap-2 font-mono text-ikincil">
                        <HardDrive size={12} className="text-soluk" />
                        {y.ad.replace("jarvis-memory_", "").replace(".db", "")}
                      </span>
                      <span className="tabular-nums text-soluk">{y.mb} MB</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-soluk">Yedek bulunamadı.</p>
              )}
            </div>
          </section>

          {/* Tüketim istatistikleri */}
          {veri?.tuketim && (
            <section className="rounded-2xl border border-[var(--color-cizgi)] bg-kart p-4 shadow-kart">
              <h2 className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-soluk">
                <BarChart3 size={13} />
                Token tüketimi · terminal oturumları
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { etik: "Toplam", d: veri.tuketim },
                  { etik: "Son 7 gün", d: veri.tuketim.son7gun },
                  { etik: "Son 30 gün", d: veri.tuketim.sonAy },
                ].map(({ etik, d }) => (
                  <div key={etik} className="rounded-xl bg-kart2 px-4 py-3">
                    <div className="text-[10px] font-medium uppercase tracking-wider text-soluk">{etik}</div>
                    <div className="mt-1.5 flex items-baseline gap-1.5">
                      <span className="text-xl font-semibold tabular-nums">{binlik(d.girdi)}</span>
                      <span className="text-[11px] text-soluk">girdi</span>
                    </div>
                    <div className="mt-0.5 flex items-baseline gap-1.5">
                      <span className="text-[15px] font-medium tabular-nums text-ikincil">{binlik(d.cikti)}</span>
                      <span className="text-[11px] text-soluk">çıktı token</span>
                    </div>
                    <div className="mt-1 text-[11px] text-soluk">{d.oturum} oturum</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Log tail */}
          <section className="rounded-2xl border border-[var(--color-cizgi)] bg-kart p-4 shadow-kart">
            <h2 className="mb-3 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-soluk">
              <ScrollText size={13} />
              llama-server log · son 40 satır
            </h2>
            {veri?.log?.length ? (
              <pre className="max-h-96 overflow-auto rounded-lg border border-[var(--color-cizgi)] bg-[#0d1017] p-3 font-mono text-[11px] leading-relaxed text-ikincil">
                {veri.log.join("\n")}
              </pre>
            ) : (
              <p className="text-[12px] text-soluk">Log yok veya erişilemedi.</p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}