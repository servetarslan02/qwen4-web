"use client";

// Sohbetlerim paneli: web sohbetlerinin listesi, arama, adlandırma, silme, yeni sohbet.
// Sidebar içinden modal olarak açılır (mobil dahil her ekranda erişilebilir).

import { useEffect, useMemo, useRef, useState } from "react";
import { MessageSquare, Plus, Search, Trash2, X, Check, Pencil, History } from "lucide-react";
import {
  sohbetleriListele,
  sohbetSil,
  sohbetAdlandir,
  sohbetlerdeAra,
  sohbetDegilmeDinleyici,
  yeniId,
  type SohbetKaydi,
} from "../lib/sohbet-depo";

function tarihMetni(ms: number): string {
  const d = new Date(ms);
  const bugun = new Date();
  const dun = new Date(Date.now() - 86400000);
  const ayniG = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (ayniG(d, bugun)) return "Bugün " + d.toTimeString().slice(0, 5);
  if (ayniG(d, dun)) return "Dün " + d.toTimeString().slice(0, 5);
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

export default function SohbetPaneli({
  acik,
  kapat,
}: {
  acik: boolean;
  kapat: () => void;
}) {
  const [liste, setListe] = useState<SohbetKaydi[]>([]);
  const [arama, setArama] = useState("");
  const [duzenlenen, setDuzenlenen] = useState<string | null>(null);
  const [taslakAd, setTaslakAd] = useState("");
  const girdiRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!acik) return;
    setListe(sohbetleriListele());
    return sohbetDegilmeDinleyici(() => setListe(sohbetleriListele()));
  }, [acik]);

  useEffect(() => {
    if (acik) setTimeout(() => girdiRef.current?.focus(), 60);
    else {
      setArama("");
      setDuzenlenen(null);
    }
  }, [acik]);

  const eslesmeler = useMemo(
    () => (arama.trim() ? sohbetlerdeAra(arama, 20) : liste.map((s) => ({ sohbet: s, parca: "", eslesen: 0 }))),
    [arama, liste]
  );

  if (!acik) return null;

  const etkinId = typeof window !== "undefined" ? localStorage.getItem("jarvis-web-etkin") : null;

  function sohbeteGit(id: string) {
    localStorage.setItem("jarvis-web-etkin", id);
    window.location.href = "/";
  }

  function yeniVeGit() {
    localStorage.removeItem("jarvis-web-etkin");
    window.location.href = "/?yeni=" + yeniId();
  }

  function adKaydet(id: string) {
    sohbetAdlandir(id, taslakAd);
    setDuzenlenen(null);
    setListe(sohbetleriListele());
  }

  function sil(id: string) {
    sohbetSil(id);
    setListe(sohbetleriListele());
  }

  return (
    <div className="fixed inset-0 z-60 flex items-start justify-center p-3 pt-14 sm:p-6 sm:pt-20">
      {/* arka plan */}
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md animate-fade-in" onClick={kapat} />

      {/* panel */}
      <div className="relative flex h-full max-h-[720px] w-full max-w-[560px] flex-col overflow-hidden rounded-3xl border border-[var(--color-cizgi)] bg-kart shadow-yukselt animate-buyu">
        {/* başlık */}
        <div className="flex items-center gap-2.5 border-b border-[var(--color-cizgi)] px-4 py-3">
          <span className="grid size-8 place-items-center rounded-xl bg-aksiyon/10 text-aksiyon">
            <MessageSquare size={15} />
          </span>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold tracking-tight">Sohbetlerim</div>
            <div className="text-[11px] text-soluk">{liste.length} web sohbeti · arşivlenir</div>
          </div>
          <button
            onClick={yeniVeGit}
            className="dokun ml-auto flex items-center gap-1.5 rounded-xl bg-aksiyon/10 px-3 py-1.5 text-[12px] font-medium text-aksiyon transition-colors hover:bg-aksiyon/20"
          >
            <Plus size={13} />
            Yeni
          </button>
          <button
            onClick={kapat}
            className="dokun grid size-8 place-items-center rounded-xl text-soluk transition-colors hover:bg-kart2 hover:text-metin"
            aria-label="Kapat"
          >
            <X size={15} />
          </button>
        </div>

        {/* arama */}
        <div className="relative border-b border-[var(--color-cizgi)] px-4 py-2.5">
          <Search size={14} className="pointer-events-none absolute left-7 top-1/2 -translate-y-1/2 text-soluk" />
          <input
            ref={girdiRef}
            value={arama}
            onChange={(e) => setArama(e.target.value)}
            placeholder="Sohbetlerde ara…"
            className="w-full rounded-xl border border-[var(--color-cizgi)] bg-kart2 py-2 pl-9 pr-3 text-[13px] outline-none transition-colors placeholder:text-soluk focus:border-[var(--color-aksiyon)]"
          />
        </div>

        {/* liste */}
        <div className="flex-1 overflow-y-auto px-2 py-2">
          {eslesmeler.length === 0 ? (
            <div className="grid place-items-center gap-2 px-4 py-12 text-center">
              <MessageSquare size={22} className="text-soluk" />
              <p className="text-[13px] text-ikincil">
                {arama ? `"${arama}" için eşleşme yok.` : "Henüz sohbet yok — yeni bir tane başlat."}
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {eslesmeler.map(({ sohbet: s, parca, eslesen }) => {
                const duzenleme = duzenlenen === s.id;
                return (
                  <li key={s.id}>
                    {duzenleme ? (
                      <div className="flex items-center gap-2 rounded-xl bg-kart2 px-3 py-2">
                        <input
                          autoFocus
                          value={taslakAd}
                          onChange={(e) => setTaslakAd(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") adKaydet(s.id);
                            if (e.key === "Escape") setDuzenlenen(null);
                          }}
                          maxLength={80}
                          className="min-w-0 flex-1 rounded-lg border border-[var(--color-aksiyon)] bg-kart px-2.5 py-1.5 text-[13px] outline-none"
                        />
                        <button
                          onClick={() => adKaydet(s.id)}
                          className="grid size-7 shrink-0 place-items-center rounded-lg text-aksiyon hover:bg-aksiyon/10"
                          aria-label="Adı kaydet"
                        >
                          <Check size={14} />
                        </button>
                      </div>
                    ) : (
                      <div
                        className={
                          "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors " +
                          (s.id === etkinId ? "bg-aksiyon/8 hover:bg-aksiyon/10" : "hover:bg-kart2/80")
                        }
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-kart2 text-ikincil">
                          {s.kaynak === "gecmis" ? <History size={13} /> : <MessageSquare size={13} />}
                        </span>
                        <button
                          onClick={() => sohbeteGit(s.id)}
                          className="min-w-0 flex-1 text-left"
                          title={s.mesajlar.length + " mesaj"}
                        >
                          <div className="truncate text-[13px] font-medium">
                            {s.baslik || "Adsız sohbet"}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-soluk">
                            <span>{tarihMetni(s.guncelleme)}</span>
                            <span>·</span>
                            <span>{s.mesajlar.length} mesaj</span>
                            {arama && eslesen > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-aksiyon">{eslesen} eşleşme</span>
                              </>
                            )}
                          </div>
                          {parca && (
                            <div className="mt-0.5 truncate text-[11px] text-soluk/80">{parca}</div>
                          )}
                        </button>
                        <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            onClick={() => {
                              setDuzenlenen(s.id);
                              setTaslakAd(s.baslik);
                            }}
                            className="grid size-7 place-items-center rounded-lg text-soluk hover:bg-kart hover:text-metin"
                            aria-label="Yeniden adlandır"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            onClick={() => sil(s.id)}
                            className="grid size-7 place-items-center rounded-lg text-soluk hover:bg-hata/10 hover:text-hata"
                            aria-label="Sohbeti sil"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}