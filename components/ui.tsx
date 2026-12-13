"use client";

import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

// ——— Ortak arayüz yapı taşları (tüm sayfalar paylaşır) ———

/** Modern sayfa başlığı: eyebrow etiketi + büyük başlık + açıklama + aksiyonlar. */
export function SayfaBasligi({
  ustBaslik,
  baslik,
  aciklama,
  aksiyon,
  genislik = "980px",
}: {
  ustBaslik?: string;
  baslik: string;
  aciklama?: string;
  aksiyon?: ReactNode;
  genislik?: string;
}) {
  return (
    <header className="relative z-10 shrink-0 border-b border-[var(--color-cizgi)] bg-panel px-6 py-5">
      <div
        className="mx-auto flex items-end justify-between gap-4"
        style={{ maxWidth: genislik }}
      >
        <div className="min-w-0">
          {ustBaslik && (
            <div className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-aksiyon">
              {ustBaslik}
            </div>
          )}
          <h1 className="truncate text-[22px] font-bold tracking-tight text-metin">{baslik}</h1>
          {aciklama && <p className="mt-0.5 text-[12.5px] text-ikincil">{aciklama}</p>}
        </div>
        {aksiyon && <div className="flex shrink-0 items-center gap-2">{aksiyon}</div>}
      </div>
    </header>
  );
}

/** Katı, modern kart. */
export function Kart({
  children,
  className = "",
  tiklanabilir = false,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  tiklanabilir?: boolean;
  onClick?: () => void;
}) {
  const ortak =
    "rounded-2xl border border-[var(--color-cizgi)] bg-kart shadow-[var(--shadow-kart)] transition-all duration-200 " +
    className;
  if (tiklanabilir) {
    return (
      <button
        onClick={onClick}
        className={ortak + " text-left hover:-translate-y-0.5 hover:border-[var(--color-cizgi-kalem)] hover:shadow-yukselt"}
      >
        {children}
      </button>
    );
  }
  return <div className={ortak}>{children}</div>;
}

/** Küçük durum rozeti. */
export function Rozet({
  children,
  renk = "soluk",
}: {
  children: ReactNode;
  renk?: "aksiyon" | "bilgi" | "hata" | "amber" | "mor" | "soluk";
}) {
  const renkler: Record<string, string> = {
    aksiyon: "bg-aksiyon/10 text-aksiyon ring-aksiyon/25",
    bilgi: "bg-bilgi/10 text-bilgi ring-bilgi/25",
    hata: "bg-hata/10 text-hata ring-hata/25",
    amber: "bg-amber/10 text-amber ring-amber/25",
    mor: "bg-mor/10 text-mor ring-mor/25",
    soluk: "bg-kart2 text-ikincil ring-[var(--color-cizgi)]",
  };
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium ring-1 ring-inset " +
        renkler[renk]
      }
    >
      {children}
    </span>
  );
}

/** Boş durum — ikon + başlık + açıklama. */
export function BosDurum({
  baslik,
  aciklama,
  ikon,
}: {
  baslik: string;
  aciklama?: string;
  ikon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <span className="grid size-12 place-items-center rounded-2xl border border-[var(--color-cizgi)] bg-kart text-soluk">
        {ikon ?? <Inbox size={20} />}
      </span>
      <div>
        <p className="text-[13.5px] font-medium text-metin">{baslik}</p>
        {aciklama && <p className="mt-1 max-w-[320px] text-[12px] text-soluk">{aciklama}</p>}
      </div>
    </div>
  );
}

/** Yükleme iskeleti — parıldayan gri blok. */
export function Iskelet({ satir = 3, className = "" }: { satir?: number; className?: string }) {
  return (
    <div className={"flex flex-col gap-2.5 " + className}>
      {Array.from({ length: satir }).map((_, i) => (
        <div
          key={i}
          className="h-3.5 animate-pulse rounded-md bg-kart2"
          style={{ width: `${88 - (i % 3) * 14}%`, animationDelay: `${i * 120}ms` }}
        />
      ))}
    </div>
  );
}

/** Arama kutusu — ikon + input + temizleme. */
export function AramaKutusu({
  deger,
  degistir,
  yerTutucu = "Ara…",
}: {
  deger: string;
  degistir: (v: string) => void;
  yerTutucu?: string;
}) {
  return (
    <label className="flex w-full items-center gap-2 rounded-xl border border-[var(--color-cizgi)] bg-kart px-3 py-2 transition-colors focus-within:border-aksiyon/40">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-soluk" aria-hidden>
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        value={deger}
        onChange={(e) => degistir(e.target.value)}
        placeholder={yerTutucu}
        className="w-full bg-transparent text-[12.5px] text-metin placeholder:text-soluk outline-none"
      />
      {deger && (
        <button
          onClick={() => degistir("")}
          className="shrink-0 text-[11px] text-soluk hover:text-metin"
          aria-label="Temizle"
        >
          ✕
        </button>
      )}
    </label>
  );
}