"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FolderKanban,
  ListTodo,
  MessageSquare,
  MessagesSquare,
  History,
  Brain,
  ScrollText,
  Monitor,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  X,
  Menu,
} from "lucide-react";
import { gorunumuUygula, type Ayarlar } from "../lib/ayarlar";
import SohbetPaneli from "./SohbetPaneli";

type Oge = { yol: string; ad: string; ikon: typeof MessageSquare };

// bölüm bölüm gruplanmış gezinme
const gruplar: { baslik: string; ogeler: Oge[] }[] = [
  {
    baslik: "Sohbet",
    ogeler: [
      { yol: "/", ad: "Sohbet", ikon: MessageSquare },
      { yol: "panel:sohbetler", ad: "Sohbetlerim", ikon: MessagesSquare },
      { yol: "/gecmis", ad: "Geçmiş", ikon: History },
    ],
  },
  {
    baslik: "Bilgi",
    ogeler: [
      { yol: "/hafiza", ad: "Hafıza", ikon: Brain },
      { yol: "/yapilacaklar", ad: "Yapılacaklar", ikon: ListTodo },
      { yol: "/projeler", ad: "Projeler", ikon: FolderKanban },
    ],
  },
  {
    baslik: "Sistem",
    ogeler: [
      { yol: "/faaliyet", ad: "Faaliyet", ikon: ScrollText },
      { yol: "/sistem", ad: "Sistem", ikon: Monitor },
      { yol: "/ayarlar", ad: "Ayarlar", ikon: Settings },
    ],
  },
];

const ogeler: Oge[] = gruplar.flatMap((g) => g.ogeler);

function ModelRozeti({ dar }: { dar: boolean }) {
  const [durum, setDurum] = useState<"kontrol" | "hazir" | "kapali">("kontrol");
  const [aralik, setAralik] = useState(30);
  useEffect(() => {
    // ayarlardaki sağlık kontrol aralığını kullan
    fetch("/api/ayarlar", { cache: "no-store" })
      .then((r) => r.json())
      .then((a: Ayarlar) => setAralik(a.saglikAraligi ?? 30))
      .catch(() => {});
  }, []);
  useEffect(() => {
    let iptal = false;
    async function kontrol() {
      try {
        const r = await fetch("/api/saglik", { cache: "no-store" });
        if (!iptal) setDurum(r.ok ? "hazir" : "kapali");
      } catch {
        if (!iptal) setDurum("kapali");
      }
    }
    kontrol();
    const t = setInterval(kontrol, Math.max(5, aralik) * 1000);
    return () => {
      iptal = true;
      clearInterval(t);
    };
  }, [aralik]);

  const renk =
    durum === "hazir"
      ? "bg-aksiyon"
      : durum === "kapali"
        ? "bg-hata"
        : "bg-soluk animate-nabiz";
  const halka =
    durum === "hazir"
      ? "bg-aksiyon/15 text-aksiyon"
      : durum === "kapali"
        ? "bg-hata/15 text-hata"
        : "bg-kart2 text-soluk";

  return (
    <div
      className={
        "dokun flex items-center gap-2.5 rounded-2xl border border-[var(--color-cizgi)] bg-kart/80 px-2.5 py-2 " +
        (dar ? "lg:justify-center lg:px-0" : "")
      }
      title={
        durum === "hazir"
          ? "llama-server hazır (18081)"
          : durum === "kapali"
            ? "llama-server kapalı — masaüstündeki Qwen4-35B kısayoluyla başlat"
            : "Kontrol ediliyor"
      }
    >
      <span className={"grid size-7 shrink-0 place-items-center rounded-xl transition-colors duration-500 " + halka}>
        <span className="relative flex size-2">
          {durum === "hazir" && (
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-aksiyon opacity-40" />
          )}
          <span className={"relative inline-flex size-2 rounded-full transition-colors duration-500 " + renk} />
        </span>
      </span>
      {!dar && (
        <div className="min-w-0">
          <div className="text-[11px] font-medium leading-tight">
            {durum === "hazir" ? "Qwen4 hazır" : durum === "kapali" ? "Model kapalı" : "Kontrol ediliyor"}
          </div>
          <div className="truncate text-[10px] text-soluk leading-tight">127.0.0.1:18081</div>
        </div>
      )}
    </div>
  );
}

function Logo({ dar }: { dar: boolean }) {
  return (
    <div
      className={"flex items-center gap-2.5 px-4 pb-4 pt-5 " + (dar ? "lg:justify-center lg:px-2" : "")}
    >
      <span className="relative grid size-9 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-aksiyon via-emerald-500 to-teal-600 text-black shadow-lg shadow-emerald-500/30">
        <Sparkles size={17} strokeWidth={2.4} className="animate-parilti" />
        <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/20" />
      </span>
      {!dar && (
        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold tracking-tight">Jarvis</div>
          <div className="truncate text-[10px] font-medium text-soluk">Qwen4 konsolu</div>
        </div>
      )}
    </div>
  );
}

function Icerik({
  dar,
  darDegistir,
  gezinmeTikla,
  panelAc,
}: {
  dar: boolean;
  darDegistir: () => void;
  gezinmeTikla?: () => void;
  panelAc: () => void;
}) {
  const yol = usePathname();
  return (
    <div className="flex h-full flex-col">
      <Logo dar={dar} />

      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-2.5 pb-2">
        {gruplar.map((grup, gi) => (
          <div key={grup.baslik}>
            {!dar && (
              <div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-soluk">
                {grup.baslik}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {grup.ogeler.map(({ yol: y, ad, ikon: Ikon }, i) => {
                const aktif = y === "/" ? yol === "/" : !y.startsWith("panel:") && yol.startsWith(y);
                const gecikme = (gi * 3 + i) * 40;
                const oge = y.startsWith("panel:") ? (
                  <button
                    key={y}
                    onClick={() => {
                      panelAc();
                      gezinmeTikla?.();
                    }}
                    title={ad}
                    className={
                      "dokun group relative flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left text-[13px] font-medium text-ikincil animate-fade-up hover:bg-kart/60 hover:text-metin " +
                      (dar ? "lg:justify-center lg:px-0" : "")
                    }
                    style={{ animationDelay: `${gecikme}ms` }}
                  >
                    <Ikon
                      size={16}
                      strokeWidth={1.8}
                      className="transition-all duration-300 group-hover:scale-105"
                    />
                    {!dar && <span className="truncate">{ad}</span>}
                  </button>
                ) : (
                  <Link
                    key={y}
                    href={y}
                    onClick={gezinmeTikla}
                    title={ad}
                    className={
                      "dokun group relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] font-medium animate-fade-up " +
                      (dar ? "lg:justify-center lg:px-0" : "") +
                      (aktif
                        ? " bg-kart2/80 text-metin shadow-[var(--shadow-parmak)]"
                        : " text-ikincil hover:bg-kart/60 hover:text-metin")
                    }
                    style={{ animationDelay: `${gecikme}ms` }}
                  >
                    {aktif && (
                      <span
                        className="absolute left-0 top-1/2 h-4.5 w-1 -translate-y-1/2 rounded-r-full bg-aksiyon"
                        style={{ boxShadow: "0 0 10px color-mix(in srgb, var(--color-aksiyon) 60%, transparent)" }}
                      />
                    )}
                    <Ikon
                      size={16}
                      strokeWidth={aktif ? 2.2 : 1.8}
                      className={
                        "transition-all duration-300 " +
                        (aktif ? "text-aksiyon scale-105" : "group-hover:scale-105")
                      }
                    />
                    {!dar && <span className="truncate">{ad}</span>}
                  </Link>
                );
                return oge;
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="flex-1" />

      <div className="flex flex-col gap-2 p-2.5">
        <ModelRozeti dar={dar} />
        <button
          onClick={darDegistir}
          className={
            "dokun hidden items-center gap-3 rounded-xl px-2.5 py-2 text-[13px] text-ikincil hover:bg-kart/60 hover:text-metin lg:flex " +
            (dar ? "lg:justify-center lg:px-0" : "")
          }
          title={dar ? "Yan çubuğu genişlet" : "Yan çubuğu daralt"}
        >
          {dar ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          {!dar && "Daralt"}
        </button>
      </div>
    </div>
  );
}

export default function Kabuk({ children }: { children: React.ReactNode }) {
  const [dar, setDar] = useState(false);
  const [mobilAcik, setMobilAcik] = useState(false);
  const [sohbetPaneli, setSohbetPaneli] = useState(false);
  const yol = usePathname();

  // açılışta görünüm ayarlarını uygula (aksan rengi, yazı boyutu, kod sarma)
  useEffect(() => {
    fetch("/api/ayarlar", { cache: "no-store" })
      .then((r) => r.json())
      .then((a: Ayarlar) => gorunumuUygula(a))
      .catch(() => {});
  }, []);

  // sayfa değişince mobil menüyü kapat
  useEffect(() => {
    setMobilAcik(false);
  }, [yol]);

  const aktifOge = ogeler.find((o) =>
    o.yol === "/" ? yol === "/" : !o.yol.startsWith("panel:") && yol.startsWith(o.yol)
  );

  return (
    <div className="relative flex h-dvh overflow-hidden">
      {/* ambient ışık küreleri */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="ışık-küre ışık-küre-a size-[420px] -left-32 -top-32 animate-suruksu" />
        <div
          className="ışık-küre ışık-küre-b size-[380px] -bottom-40 left-1/3 animate-suruksu"
          style={{ animationDelay: "-5s", animationDuration: "18s" }}
        />
      </div>

      {/* Masaüstü yan çubuk — buzlu cam */}
      <aside
        className={
          "cam-kalın relative z-10 hidden shrink-0 border-r border-[var(--color-cizgi)] transition-[width] duration-300 lg:block " +
          (dar ? "w-[60px]" : "w-[236px]")
        }
      >
        <Icerik
          dar={dar}
          darDegistir={() => setDar((d) => !d)}
          panelAc={() => setSohbetPaneli(true)}
        />
      </aside>

      {/* Mobil üst bar — buzlu cam */}
      <div className="cam-kalın fixed inset-x-0 top-0 z-30 flex h-13 items-center gap-2 border-b border-[var(--color-cizgi)] px-3 lg:hidden">
        <button
          onClick={() => setMobilAcik(true)}
          className="dokun grid size-9 place-items-center rounded-xl text-ikincil hover:bg-kart hover:text-metin"
          aria-label="Menüyü aç"
        >
          <Menu size={18} />
        </button>
        <span className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="grid size-6.5 place-items-center rounded-xl bg-gradient-to-br from-aksiyon to-emerald-600 text-black shadow shadow-emerald-500/25">
            <Sparkles size={13} strokeWidth={2.4} />
          </span>
          {aktifOge?.ad ?? "Jarvis"}
        </span>
      </div>

      {/* Mobil drawer — spring kayma */}
      {mobilAcik && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-md animate-fade-in"
            onClick={() => setMobilAcik(false)}
          />
          <div className="cam-kalın absolute inset-y-0 left-0 w-[272px] border-r border-[var(--color-cizgi)] shadow-yukselt animate-kay-zemin">
            <button
              onClick={() => setMobilAcik(false)}
              className="dokun absolute right-2 top-3.5 grid size-8 place-items-center rounded-xl text-ikincil hover:bg-kart hover:text-metin"
              aria-label="Kapat"
            >
              <X size={16} />
            </button>
            <Icerik
              dar={false}
              darDegistir={() => {}}
              gezinmeTikla={() => setMobilAcik(false)}
              panelAc={() => {
                setMobilAcik(false);
                setSohbetPaneli(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Sohbetlerim paneli */}
      <SohbetPaneli acik={sohbetPaneli} kapat={() => setSohbetPaneli(false)} />

      {/* İçerik */}
      <div className="relative z-10 min-w-0 flex-1 overflow-hidden pt-13 lg:pt-0">{children}</div>
    </div>
  );
}