"use client";

import { ReactNode } from "react";

// ——— Ayarlar sayfasında kullanılan iOS tarzı kontrol bileşenleri ———

export function Bolum({
  ikon: Ikon,
  baslik,
  aciklama,
  cocuk,
  sira = 0,
}: {
  ikon: React.ComponentType<{ size?: number; className?: string }>;
  baslik: string;
  aciklama: string;
  cocuk: ReactNode;
  sira?: number;
}) {
  return (
    <section
      className="animate-fade-up overflow-hidden rounded-[24px] border border-[var(--color-cizgi)] bg-panel shadow-[var(--shadow-kart)]"
      style={{ animationDelay: `${sira * 90}ms` }}
    >
      <header className="flex items-center gap-3.5 border-b border-[var(--color-cizgi)] px-6 py-4.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aksiyon/20 to-aksiyon/5 text-aksiyon ring-1 ring-inset ring-aksiyon/20">
          <Ikon size={17} />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold tracking-tight">{baslik}</h2>
          <p className="text-[12px] text-ikincil">{aciklama}</p>
        </div>
      </header>
      <div className="px-6 py-2">{cocuk}</div>
    </section>
  );
}

export function Satir({
  baslik,
  ipucu,
  cocuk,
  dikey = false,
}: {
  baslik: string;
  ipucu?: string;
  cocuk: ReactNode;
  dikey?: boolean;
}) {
  return (
    <div
      className={
        "flex gap-4 py-4 " +
        (dikey ? "flex-col" : "items-center justify-between") +
        " [&:not(:last-child)]:border-b [&:not(:last-child)]:border-[var(--color-cizgi)]"
      }
    >
      <div className="min-w-0">
        <div className="text-[13px] font-medium">{baslik}</div>
        {ipucu && <div className="mt-0.5 text-[12px] leading-snug text-soluk">{ipucu}</div>}
      </div>
      <div className={dikey ? "" : "shrink-0"}>{cocuk}</div>
    </div>
  );
}

export function Anahtar({
  acik,
  degistir,
  etiket,
}: {
  acik: boolean;
  degistir: (v: boolean) => void;
  etiket: string;
}) {
  return (
    <button
      role="switch"
      aria-checked={acik}
      aria-label={etiket}
      onClick={() => degistir(!acik)}
      className={
        "relative h-7.5 w-13 rounded-full transition-colors duration-300 " +
        (acik
          ? "bg-aksiyon shadow-[0_0_12px_color-mix(in_srgb,var(--color-aksiyon)_35%,transparent)]"
          : "bg-kart2 ring-1 ring-inset ring-[var(--color-cizgi-kalem)]")
      }
    >
      <span
        className={
          "absolute top-0.5 size-6.5 rounded-full bg-white shadow-md transition-[left] duration-300 " +
          (acik ? "left-[calc(100%-27px)]" : "left-0.5")
        }
        style={{ transitionTimingFunction: "var(--ease-spring)" }}
      />
    </button>
  );
}

export function Kaydirici({
  deger,
  min,
  max,
  adim,
  degistir,
  birim = "",
}: {
  deger: number;
  min: number;
  max: number;
  adim: number;
  degistir: (v: number) => void;
  birim?: string;
}) {
  const yuzde = ((deger - min) / (max - min)) * 100;
  return (
    <div className="flex w-[240px] items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={adim}
        value={deger}
        onChange={(e) => degistir(Number(e.target.value))}
        className="ayar-kaydirici h-1.5 w-full cursor-pointer appearance-none rounded-full"
        style={{
          background: `linear-gradient(to right, var(--color-aksiyon) ${yuzde}%, #26262d ${yuzde}%)`,
        }}
      />
      <span className="w-14 shrink-0 rounded-lg bg-kart2 px-2 py-1 text-center font-mono text-[11px] text-ikincil ring-1 ring-inset ring-white/5">
        {deger}
        {birim}
      </span>
    </div>
  );
}

export function Segment<T extends string>({
  secili,
  secenekler,
  degistir,
}: {
  secili: T;
  secenekler: { deger: T; ad: string }[];
  degistir: (v: T) => void;
}) {
  const indeks = Math.max(
    0,
    secenekler.findIndex((s) => s.deger === secili),
  );
  return (
    <div className="relative flex rounded-full border border-[var(--color-cizgi)] bg-kart p-1">
      {/* kayan pill */}
      <span
        className="absolute bottom-1 top-1 rounded-full bg-kart2 shadow-[var(--shadow-parmak)] ring-1 ring-inset ring-white/10 transition-[left,width] duration-300"
        style={{
          left: `calc(${(indeks * 100) / secenekler.length}% + 4px)`,
          width: `calc(${100 / secenekler.length}% - 8px)`,
          transitionTimingFunction: "var(--ease-spring)",
        }}
        aria-hidden
      />
      {secenekler.map((s) => (
        <button
          key={s.deger}
          onClick={() => degistir(s.deger)}
          className={
            "relative z-10 flex-1 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors duration-300 " +
            (secili === s.deger ? "text-metin" : "text-soluk hover:text-ikincil")
          }
        >
          {s.ad}
        </button>
      ))}
    </div>
  );
}

export function RenkSwatch({
  renk,
  secili,
  sec,
  ad,
}: {
  renk: string;
  secili: boolean;
  sec: () => void;
  ad: string;
}) {
  return (
    <button
      onClick={sec}
      title={ad}
      aria-label={ad}
      className={
        "dokun group relative grid size-10 place-items-center rounded-2xl border transition-all duration-300 " +
        (secili
          ? "border-white/25 scale-105"
          : "border-[var(--color-cizgi)] hover:scale-105 hover:border-[var(--color-cizgi-kalem)]")
      }
      style={{
        background: renk + "1f",
        boxShadow: secili
          ? `0 0 16px ${renk}55, var(--shadow-parmak)`
          : "var(--shadow-parmak)",
      }}
    >
      <span
        className="size-5 rounded-xl transition-transform duration-300"
        style={{
          background: renk,
          transform: secili ? "scale(1)" : "scale(0.85)",
          transitionTimingFunction: "var(--ease-spring)",
        }}
      />
      {secili && (
        <span
          className="animate-buyu absolute -right-1.5 -top-1.5 grid size-4.5 place-items-center rounded-full bg-white text-black shadow-md"
          style={{ animationDuration: "0.35s" }}
        >
          <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
            <path d="M2 6.5L4.5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
      )}
    </button>
  );
}