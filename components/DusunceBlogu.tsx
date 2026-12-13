"use client";

import { useEffect, useState } from "react";
import { Brain, ChevronDown, Loader2 } from "lucide-react";

// Akıl yürütme (reasoning) içeriği — katlanabilir "düşünme" bloğu.
// Akış sürerken otomatik açık, yanıt bitince otomatik kapalı gelir.
export function DusunceBlogu({
  icerik,
  akis,
}: {
  icerik: string;
  akis: boolean;
}) {
  const [acik, setAcik] = useState(akis);

  // akış bitince bir kez otomatik kapat
  useEffect(() => {
    if (!akis) setAcik(false);
  }, [akis]);

  if (!icerik) return null;

  return (
    <div className="mb-2 overflow-hidden rounded-xl border border-[var(--color-cizgi)] bg-kart/60">
      <button
        onClick={() => setAcik((a) => !a)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-kart2"
        aria-expanded={acik}
      >
        {akis ? (
          <Loader2 size={12} className="shrink-0 animate-spin text-mor" />
        ) : (
          <Brain size={12} className="shrink-0 text-mor" />
        )}
        <span className="flex-1 text-[11.5px] font-medium text-ikincil">
          {akis ? "Düşünüyor…" : "Akıl yürütme"}
        </span>
        <span className="text-[10px] text-soluk">
          {icerik.trim().split(/\s+/).length} sözcük
        </span>
        <ChevronDown
          size={12}
          className={"text-soluk transition-transform duration-200 " + (acik ? "rotate-180" : "")}
        />
      </button>
      {acik && (
        <div className="border-t border-[var(--color-cizgi)] px-3.5 py-2.5">
          <p className="max-h-44 overflow-y-auto text-[12px] leading-relaxed whitespace-pre-wrap text-soluk">
            {icerik}
          </p>
        </div>
      )}
    </div>
  );
}