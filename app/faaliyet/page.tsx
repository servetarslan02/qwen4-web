"use client";

import { useEffect, useState } from "react";
import { Loader2, AlertTriangle, ChevronRight } from "lucide-react";

type Olay = {
  zaman?: string;
  olay?: string;
  oturum?: string;
  ajan?: string;
  arac?: string;
  girdi?: string;
  cikti?: string;
  [k: string]: unknown;
};

const ajanRenk: Record<string, string> = {
  root: "bg-bilgi/10 text-bilgi border-bilgi/20",
  studyo: "bg-amber/10 text-amber border-amber/20",
  web: "bg-aksiyon/10 text-aksiyon border-aksiyon/20",
};

export default function Faaliyet() {
  const [olaylar, setOlaylar] = useState<Olay[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [ajan, setAjan] = useState("");
  const [hataSadece, setHataSadece] = useState(false);
  const [acik, setAcik] = useState<number | null>(null);

  useEffect(() => {
    const p = new URLSearchParams({ adet: "150" });
    if (ajan) p.set("ajan", ajan);
    if (hataSadece) p.set("hata", "1");
    fetch(`/api/faaliyet?${p}`)
      .then(async (r) => {
        const j = await r.json();
        if (j.hata) throw new Error(j.mesaj);
        setOlaylar(j.olaylar);
      })
      .catch((e) => setHata(e instanceof Error ? e.message : String(e)));
  }, [ajan, hataSadece]);

  const hataSayisi = (olaylar ?? []).filter((o) => JSON.stringify(o).includes("error")).length;

  return (
    <div className="flex h-full flex-col">
      <header className="cam-kalın relative z-10 shrink-0 border-b border-[var(--color-cizgi)] px-5 py-4">
        <div className="mx-auto flex max-w-[900px] flex-wrap items-end gap-3">
          <div>
            <div className="mb-0.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-aksiyon">
              Denetim akışı
            </div>
            <h1 className="text-[22px] font-bold tracking-tight">Faaliyet</h1>
            <p className="text-[12.5px] text-ikincil">
              {olaylar ? `${olaylar.length} olay` : "yükleniyor…"}
              {hataSayisi > 0 ? ` · ${hataSayisi} hatalı` : ""}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <select
              value={ajan}
              onChange={(e) => setAjan(e.target.value)}
              className="rounded-xl border border-[var(--color-cizgi)] bg-kart px-2.5 py-2 text-[13px] outline-none transition-colors focus:border-aksiyon/40"
            >
              <option value="">tüm ajanlar</option>
              <option value="root">root</option>
              <option value="studyo">studyo</option>
              <option value="web">web</option>
            </select>
            <button
              onClick={() => setHataSadece(!hataSadece)}
              className={
                "flex items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] transition-colors " +
                (hataSadece
                  ? "border-hata/40 bg-hata/10 text-hata"
                  : "border-[var(--color-cizgi)] bg-kart text-ikincil hover:border-[var(--color-cizgi-kalem)]")
              }
            >
              <AlertTriangle size={13} />
              hatalar
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[900px] px-5 py-4">
          {hata && (
            <p className="rounded-xl border border-hata/40 bg-hata/10 p-4 text-sm">Hata: {hata}</p>
          )}
          {!olaylar && !hata && (
            <p className="flex items-center justify-center gap-2 py-24 text-sm text-soluk">
              <Loader2 size={14} className="animate-spin" /> Yükleniyor…
            </p>
          )}

          <ol className="relative border-l border-[var(--color-cizgi)] pl-5">
            {olaylar?.map((o, i) => {
              const hataVar = JSON.stringify(o).includes("error");
              return (
                <li key={i} className="relative mb-1">
                  <span
                    className={
                      "absolute -left-[26px] top-3.5 size-2 rounded-full border-2 border-zemin " +
                      (hataVar ? "bg-hata" : "bg-soluk/60")
                    }
                  />
                  <button
                    onClick={() => setAcik(acik === i ? null : i)}
                    className={
                      "w-full rounded-lg px-3 py-2 text-left transition-colors " +
                      (acik === i ? "bg-kart" : "hover:bg-kart/60")
                    }
                  >
                    <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
                      <span className="tabular-nums text-soluk">{o.zaman?.slice(11) ?? "?"}</span>
                      <ChevronRight
                        size={13}
                        className={
                          "text-soluk transition-transform " + (acik === i ? "rotate-90" : "")
                        }
                      />
                      <span className="font-medium">{o.olay}</span>
                      {o.arac && (
                        <span className="rounded-md border border-[var(--color-cizgi)] bg-kart2 px-1.5 py-0.5 font-mono text-[11px] text-ikincil">
                          {o.arac}
                        </span>
                      )}
                      {o.ajan && (
                        <span
                          className={
                            "rounded-md border px-1.5 py-0.5 text-[11px] " +
                            (ajanRenk[o.ajan] ?? "bg-kart2 text-ikincil border-[var(--color-cizgi)]")
                          }
                        >
                          {o.ajan}
                        </span>
                      )}
                      {hataVar && (
                        <span className="flex items-center gap-1 rounded-md bg-hata/10 px-1.5 py-0.5 text-[11px] text-hata">
                          <AlertTriangle size={10} />
                          hata
                        </span>
                      )}
                    </div>
                    {acik === i && (
                      <pre className="mt-2 max-h-72 overflow-auto rounded-lg border border-[var(--color-cizgi)] bg-[#0d1017] p-3 font-mono text-[11px] leading-relaxed text-ikincil">
                        {JSON.stringify(o, null, 2)}
                      </pre>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>

          {olaylar && olaylar.length === 0 && !hata && (
            <p className="py-20 text-center text-sm text-soluk">Bugün için olay yok.</p>
          )}
        </div>
      </main>
    </div>
  );
}