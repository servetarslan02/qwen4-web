"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Circle, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { SayfaBasligi } from "../../components/ui";

type Todo = {
  id: string;
  aciklama: string;
  durum: "bekliyor" | "yapiliyor" | "tamam";
  olusturma: string;
  guncelleme: string;
};

const durumlar: { deger: Todo["durum"]; ad: string }[] = [
  { deger: "bekliyor", ad: "Bekliyor" },
  { deger: "yapiliyor", ad: "Yapılıyor" },
  { deger: "tamam", ad: "Tamam" },
];

export default function YapilacaklarPage() {
  const [todos, setTodos] = useState<Todo[] | null>(null);
  const [yeni, setYeni] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(async () => {
    setYenileniyor(true);
    try {
      const r = await fetch("/api/todos", { cache: "no-store" });
      const j = await r.json();
      if (j.hata) throw new Error(j.mesaj);
      setTodos(j.todos);
      setHata(null);
    } catch (e) {
      setHata(e instanceof Error ? e.message : "Liste okunamadı.");
    } finally {
      setYenileniyor(false);
    }
  }, []);

  useEffect(() => {
    yukle();
  }, [yukle]);

  async function ekle() {
    const metin = yeni.trim();
    if (!metin) return;
    setYeni("");
    try {
      await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aciklamalar: [metin] }),
      });
      yukle();
    } catch {
      setHata("Kayıt eklenemedi.");
    }
  }

  async function durumDegistir(t: Todo) {
    const sira: Record<Todo["durum"], Todo["durum"]> = {
      bekliyor: "yapiliyor",
      yapiliyor: "tamam",
      tamam: "bekliyor",
    };
    try {
      await fetch("/api/todos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: t.id, durum: sira[t.durum] }),
      });
      yukle();
    } catch {
      setHata("Durum güncellenemedi.");
    }
  }

  async function sil(id: string) {
    try {
      await fetch("/api/todos?id=" + encodeURIComponent(id), { method: "DELETE" });
      yukle();
    } catch {
      setHata("Silinemedi.");
    }
  }

  const bekleyen = todos?.filter((t) => t.durum !== "tamam").length ?? 0;

  return (
    <div className="relative flex h-full flex-col">
      <SayfaBasligi
        ustBaslik="Plan"
        baslik="Yapılacaklar"
        aciklama={bekleyen > 0 ? `${bekleyen} açık iş` : "Her şey tamam"}
        genislik="860px"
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
        <div className="mx-auto flex max-w-[860px] flex-col gap-4 px-6 py-6" data-todo-liste>
          {/* ekleme */}
          <div className="flex items-center gap-2">
            <input
              value={yeni}
              onChange={(e) => setYeni(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") ekle();
              }}
              placeholder="Yeni yapılacak iş… (Enter)"
              className="flex-1 rounded-xl border border-[var(--color-cizgi)] bg-kart px-4 py-2.5 text-[13px] text-metin placeholder:text-soluk outline-none transition-colors focus:border-[var(--color-cizgi-kalem)]"
            />
            <button
              onClick={ekle}
              disabled={!yeni.trim()}
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-aksiyon/10 text-aksiyon ring-1 ring-inset ring-aksiyon/25 transition-colors hover:bg-aksiyon/20 disabled:opacity-40"
              aria-label="Ekle"
            >
              <Plus size={16} />
            </button>
          </div>

          {hata && (
            <div className="rounded-2xl border border-hata/30 bg-hata/10 px-4 py-3 text-[13px] text-hata">
              {hata}
            </div>
          )}

          {!todos && !hata && (
            <div className="grid place-items-center gap-2 py-20 text-ikincil">
              <span className="yaziyor-nokta size-1.5 rounded-full bg-aksiyon" />
              <span className="text-[13px]">Liste yükleniyor…</span>
            </div>
          )}

          {todos?.length === 0 && (
            <div className="grid place-items-center gap-2 py-20 text-ikincil">
              <CheckCircle2 size={24} className="text-aksiyon" />
              <p className="text-[13px]">Liste boş — sohbet sırasında Jarvis de iş ekleyebilir.</p>
            </div>
          )}

          {todos?.map((t, i) => (
            <div
              key={t.id}
              className={
                "group flex animate-fade-up items-start gap-3 rounded-2xl border border-[var(--color-cizgi)] bg-kart/80 p-4 transition-colors hover:border-[var(--color-cizgi-kalem)] " +
                (t.durum === "tamam" ? "opacity-60" : "")
              }
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <button
                onClick={() => durumDegistir(t)}
                className={
                  "mt-0.5 shrink-0 transition-colors " +
                  (t.durum === "tamam"
                    ? "text-aksiyon"
                    : t.durum === "yapiliyor"
                      ? "text-bilgi"
                      : "text-soluk hover:text-metin")
                }
                title={durumlar.find((d) => d.deger === t.durum)?.ad + " — tıkla değiştir"}
              >
                {t.durum === "tamam" ? (
                  <CheckCircle2 size={18} />
                ) : t.durum === "yapiliyor" ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Circle size={18} />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={
                    "text-[13px] leading-snug " +
                    (t.durum === "tamam" ? "text-soluk line-through" : "text-metin")
                  }
                >
                  {t.aciklama}
                </p>
                <p className="mt-1 text-[10px] text-soluk">
                  {t.durum === "tamam"
                    ? "tamamlandı"
                    : "ekleme: " + t.olusturma.slice(0, 10)}
                </p>
              </div>
              <button
                onClick={() => sil(t.id)}
                className="mt-0.5 shrink-0 text-soluk opacity-0 transition-all hover:text-hata group-hover:opacity-100"
                aria-label="Sil"
                title="Sil"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}