"use client";

import { useEffect, useState } from "react";
import { FolderKanban, RefreshCw, GitBranch, Terminal, ExternalLink, Clock, HardDrive } from "lucide-react";
import { SayfaBasligi } from "../../components/ui";

type Proje = {
  ad: string;
  yol: string;
  git: boolean;
  ogeSayisi: number;
  boyutMb: number;
  guncelleme: string;
  not: string | null;
};

// bilinen projelerin kısayol etiketleri
const etiketler: Record<string, { ad: string; renk: string; komut?: string }> = {
  "Jarvis-Qwen4": {
    ad: "Jarvis Terminal",
    renk: "text-aksiyon bg-aksiyon/10",
    komut: "cd C:\\Users\\serve\\.gemini\\antigravity\\scratch\\Jarvis-Qwen4",
  },
  "Jarvis-Qwen4-Web": {
    ad: "Web Konsolu",
    renk: "text-bilgi bg-bilgi/10",
    komut: "cd C:\\Users\\serve\\.gemini\\antigravity\\scratch\\Jarvis-Qwen4-Web; npm run dev",
  },
};

export default function ProjelerPage() {
  const [projeler, setProjeler] = useState<Proje[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);

  async function yukle() {
    setYenileniyor(true);
    try {
      const r = await fetch("/api/projeler", { cache: "no-store" });
      const j = await r.json();
      if (j.hata) throw new Error(j.mesaj);
      setProjeler(j.projeler);
      setHata(null);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Projeler okunamadı.");
    } finally {
      setYenileniyor(false);
    }
  }

  useEffect(() => {
    yukle();
  }, []);

  return (
    <div className="relative flex h-full flex-col">
      <SayfaBasligi
        ustBaslik="Çalışma alanları"
        baslik="Projeler"
        aciklama="Scratch klasöründeki çalışma alanları"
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
          {hata && (
            <div className="rounded-2xl border border-hata/30 bg-hata/10 px-4 py-3 text-[13px] text-hata">
              {hata}
            </div>
          )}
          {!projeler && !hata && (
            <div className="grid place-items-center gap-2 py-20 text-ikincil">
              <span className="yaziyor-nokta size-1.5 rounded-full bg-aksiyon" />
              <span className="text-[13px]">Projeler taranıyor…</span>
            </div>
          )}
          {projeler?.map((p, i) => {
            const etik = etiketler[p.ad];
            return (
              <article
                key={p.ad}
                className="animate-fade-up rounded-3xl border border-[var(--color-cizgi)] bg-kart/80 p-5 shadow-kart transition-colors hover:border-[var(--color-cizgi-kalem)]"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div className="flex items-start gap-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-kart2 text-ikincil ring-1 ring-inset ring-[var(--color-cizgi)]">
                    <FolderKanban size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-[15px] font-semibold tracking-tight">{p.ad}</h2>
                      {etik ? (
                        <span className={"rounded-full px-2 py-0.5 text-[10px] font-semibold " + etik.renk}>
                          {etik.ad}
                        </span>
                      ) : null}
                      {p.git && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-kart2 px-2 py-0.5 text-[10px] text-ikincil">
                          <GitBranch size={10} /> git
                        </span>
                      )}
                    </div>
                    {p.not && <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-ikincil">{p.not}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-soluk">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} /> {p.guncelleme}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <HardDrive size={11} /> ~{p.boyutMb} MB
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">{p.yol}</span>
                    </div>
                  </div>
                  {etik?.komut && (
                    <a
                      href={"vscode://file/" + p.yol.replace(/\\/g, "/")}
                      className="dokun flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--color-cizgi)] bg-kart2 px-3 py-2 text-[12px] text-ikincil transition-colors hover:border-[var(--color-cizgi-kalem)] hover:text-metin"
                      title="Editörde aç"
                    >
                      <ExternalLink size={12} />
                      Editör
                    </a>
                  )}
                </div>
                {etik?.komut && (
                  <div className="mt-3 rounded-xl border border-[var(--color-cizgi)] bg-kart2/60 px-3.5 py-2.5">
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-soluk">
                      <Terminal size={10} /> hızlı başlatma
                    </div>
                    <code className="block overflow-x-auto whitespace-nowrap font-mono text-[12px] text-aksiyon">
                      {etik.komut}
                    </code>
                  </div>
                )}
              </article>
            );
          })}
          {projeler && projeler.length === 0 && (
            <div className="grid place-items-center gap-2 py-20 text-ikincil">
              <FolderKanban size={24} className="text-soluk" />
              <p className="text-[13px]">scratch klasöründe proje bulunamadı.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}