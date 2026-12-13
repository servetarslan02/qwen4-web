"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Star, GitBranch, Loader2, MessageSquarePlus, Trash2 } from "lucide-react";
import { SayfaBasligi } from "../../components/ui";
import { sohbetleriListele, sohbetSil, sohbetDegilmeDinleyici } from "../../lib/sohbet-depo";
import type { SohbetKaydi } from "../../lib/sohbet-depo";

type Oturum = {
  id: string;
  title: string | null;
  created_at: string;
  working_dir: string | null;
  starred: number;
  parent_id: string | null;
  input_tokens: number;
  output_tokens: number;
  cost: number;
  kayit: number;
};

export default function Gecmis() {
  const [oturumlar, setOturumlar] = useState<Oturum[] | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [filtre, setFiltre] = useState("");
  const [webSohbetler, setWebSohbetler] = useState<SohbetKaydi[]>([]);

  useEffect(() => {
    fetch("/api/gecmis")
      .then(async (r) => {
        const j = await r.json();
        if (j.hata) throw new Error(j.mesaj);
        setOturumlar(j.oturumlar);
      })
      .catch((e) => setHata(e instanceof Error ? e.message : String(e)));
  }, []);

  const webYenile = useCallback(() => setWebSohbetler(sohbetleriListele()), []);
  useEffect(() => {
    webYenile();
    return sohbetDegilmeDinleyici(webYenile);
  }, [webYenile]);

  const gosterilen = (oturumlar ?? []).filter((o) =>
    filtre ? (o.title ?? o.id).toLowerCase().includes(filtre.toLowerCase()) : true
  );

  const toplamKayit = (oturumlar ?? []).reduce((a, o) => a + o.kayit, 0);

  return (
    <div className="flex h-full flex-col">
      <SayfaBasligi
        ustBaslik="Arsiv"
        baslik="Geçmiş"
        aciklama={oturumlar ? `${oturumlar.length} oturum · ${toplamKayit} kayıt` : "session.db"}
        aksiyon={
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-soluk" />
            <input
              value={filtre}
              onChange={(e) => setFiltre(e.target.value)}
              placeholder="Başlık ara…"
              className="w-64 rounded-xl border border-[var(--color-cizgi)] bg-kart py-2 pl-9 pr-3 text-[13px] outline-none transition-colors placeholder:text-soluk focus:border-aksiyon/40"
            />
          </div>
        }
      />

      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[980px] px-5 py-5">
          {/* ——— bu tarayıcıdaki web sohbetleri ——— */}
          <section className="mb-6">
            <h2 className="mb-2 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-soluk">
              <MessageSquarePlus size={13} /> Web sohbetlerim ({webSohbetler.length})
            </h2>
            {webSohbetler.length === 0 ? (
              <p className="rounded-xl border border-[var(--color-cizgi)] px-4 py-3 text-[12px] text-soluk">
                Henüz web sohbeti yok. Sohbet ekranında yazdıkların burada birikir; yenilesen de silinmez.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {webSohbetler.map((s) => (
                  <li
                    key={s.id}
                    className="group flex items-center gap-2.5 rounded-xl border border-transparent px-3.5 py-2.5 transition-colors hover:border-[var(--color-cizgi)] hover:bg-kart"
                  >
                    <a
                      href={`/?oturum=${encodeURIComponent(s.id)}`}
                      className="min-w-0 flex-1 truncate text-[13.5px] font-medium hover:underline"
                      title={s.baslik}
                    >
                      {s.baslik}
                    </a>
                    <span className="shrink-0 rounded-md bg-kart2 px-2 py-0.5 text-[11px] tabular-nums text-ikincil">
                      {s.mesajlar.length} mesaj
                    </span>
                    <span className="w-24 shrink-0 text-right text-[11px] tabular-nums text-soluk">
                      {new Date(s.guncelleme).toLocaleDateString("tr-TR")}{" "}
                      {new Date(s.guncelleme).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <button
                      onClick={() => sohbetSil(s.id)}
                      title="Sohbeti sil"
                      className="shrink-0 rounded-lg p-1.5 text-soluk opacity-0 transition-all hover:bg-hata/10 hover:text-hata group-hover:opacity-100"
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <h2 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-soluk">
            Terminal oturumları (salt okuma)
          </h2>

          {hata && (
            <p className="rounded-xl border border-hata/40 bg-hata/10 p-4 text-sm">
              Veritabanı okunamadı: {hata}
            </p>
          )}
          {!oturumlar && !hata && (
            <p className="flex items-center justify-center gap-2 py-24 text-sm text-soluk">
              <Loader2 size={14} className="animate-spin" /> Yükleniyor…
            </p>
          )}

          <ul className="flex flex-col gap-1.5">
            {gosterilen.map((o) => (
              <li
                key={o.id}
                className="group rounded-xl border border-transparent px-3.5 py-3 transition-colors hover:border-[var(--color-cizgi)] hover:bg-kart"
              >
                <div className="flex items-center gap-2.5">
                  {o.starred ? (
                    <Star size={13} className="shrink-0 fill-amber text-amber" />
                  ) : null}
                  <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">
                    {o.title ?? o.id.slice(0, 8)}
                  </span>
                  {o.parent_id && (
                    <span className="flex shrink-0 items-center gap-1 rounded-md bg-amber/10 px-1.5 py-0.5 text-[10px] font-medium text-amber">
                      <GitBranch size={10} />
                      dallanma
                    </span>
                  )}
                  <span className="shrink-0 rounded-md bg-kart2 px-2 py-0.5 text-[11px] tabular-nums text-ikincil">
                    {o.kayit} kayıt
                  </span>
                  <span className="shrink-0 text-[11px] tabular-nums text-soluk">
                    {((o.input_tokens + o.output_tokens) / 1000).toFixed(1)}K token
                  </span>
                  <span className="w-24 shrink-0 text-right text-[11px] tabular-nums text-soluk">
                    {new Date(o.created_at).toLocaleDateString("tr-TR")}{" "}
                    {new Date(o.created_at).toLocaleTimeString("tr-TR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <a
                    href={`/?oturum=${encodeURIComponent(o.id)}`}
                    title="Bu oturumu sohbette aç ve devam et"
                    className="shrink-0 rounded-lg border border-[var(--color-cizgi)] bg-kart2 px-2.5 py-1 text-[11px] font-medium text-ikincil transition-colors hover:border-[var(--color-cizgi-kalem)] hover:text-fg"
                  >
                    Devam et
                  </a>
                </div>
                {o.working_dir && (
                  <div className="mt-1 truncate pl-6 font-mono text-[11px] text-soluk">
                    {o.working_dir}
                  </div>
                )}
              </li>
            ))}
          </ul>

          {oturumlar && gosterilen.length === 0 && !hata && (
            <p className="py-20 text-center text-sm text-soluk">Eşleşen oturum yok.</p>
          )}
        </div>
      </main>
    </div>
  );
}