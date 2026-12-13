"use client";

import { memo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Check, Copy } from "lucide-react";
import "highlight.js/styles/github-dark.min.css";

function KodBlogu({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  const [kopyalandi, setKopyalandi] = useState(false);
  const dil = /language-(\w+)/.exec(className || "")?.[1] ?? "";

  // içerikten metni çıkar
  let metin = "";
  const topla = (c: unknown) => {
    if (typeof c === "string" || typeof c === "number") metin += String(c);
    else if (Array.isArray(c)) c.forEach(topla);
    else if (c && typeof c === "object" && "props" in c) {
      const props = (c as { props?: { children?: unknown } }).props;
      if (props && "children" in props) topla(props.children);
    }
  };
  topla(children);
  metin = metin.replace(/\n$/, "");

  async function kopyala() {
    try {
      await navigator.clipboard.writeText(metin);
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 1600);
    } catch {
      /* pano yok */
    }
  }

  return (
    <div className="group/kod my-3 overflow-hidden rounded-xl border border-[var(--color-cizgi)] bg-[#0d1017]">
      <div className="flex items-center justify-between border-b border-[var(--color-cizgi)] bg-white/[0.02] px-3 py-1.5">
        <span className="text-[11px] font-medium text-soluk">
          {dil || "kod"}
        </span>
        <button
          onClick={kopyala}
          className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] text-ikincil transition-colors hover:bg-white/5 hover:text-metin"
          title="Kopyala"
        >
          {kopyalandi ? (
            <>
              <Check size={12} className="text-aksiyon" />
              <span className="text-aksiyon">Kopyalandı</span>
            </>
          ) : (
            <>
              <Copy size={12} />
              Kopyala
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 text-[12.5px] leading-relaxed">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

function MesajIcerikImpl({ icerik }: { icerik: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { detect: true, ignoreIllegals: true }]]}
        components={{
          pre: ({ children }) => {
            const cocuk = Array.isArray(children) ? children[0] : children;
            const p = (cocuk as { props?: { className?: string; children?: React.ReactNode } })?.props ?? {};
            return <KodBlogu className={p.className}>{p.children}</KodBlogu>;
          },
        }}
      >
        {icerik}
      </ReactMarkdown>
    </div>
  );
}

export const MesajIcerik = memo(MesajIcerikImpl);