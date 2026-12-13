import { NextResponse } from "next/server";
import { ARAC_LISTESI, aracUygula } from "../../../lib/araclar";
import { llamaHeaders } from "../../../lib/llama";
import { LLAMA_URL } from "../../../lib/paths";

// 18081'e doğrudan tarayıcı erişimi CORS'a takılıyor; sunucu tarafında aktarıyoruz.
const MODELLER_URL = `${LLAMA_URL}/v1/chat/completions`;
const MAX_DONGU = 10; // araç çağrısı zinciri üst sınırı

const ARAC_TALIMATI =
  "\n\nSenin araçların (Jarvis yeteneklerinin web'deki karşılığı):\n" +
  "- hafiza_ara / hafiza_baglam / hafiza_durum: kalıcı hafıza arama, konu bağlamı, motor özeti. " +
  "Kullanıcı geçmiş tercih/karar/yaşanan sorarsa önce bunları kullan.\n" +
  "- hafiza_ekle: doğrulanmış tekil bilgi/tercih/karar yaz. hafiza_konsolide: uzun konuşmadan çok madde çıkar. " +
  "arsivle: eskimiş kaydı kapat.\n" +
  "- todo_olustur / todo_listele / todo_guncelle: kullanıcının kişisel yapılacaklar listesi.\n" +
  "- not_listele / not_oku / not_yaz: kalıcı markdown notlar; uzun rapor ve kararları not_yaz ile sakla.\n" +
  "- oturum_listele / oturum_oku: terminal Jarvis'in geçmiş sohbetlerini gör ve oku.\n" +
  "- web_ara / sayfa_oku: internetten güncel bilgi ara ve sayfayı oku.\n" +
  "- powershell: Windows komutları (silme/kapatma engelli; o tür işi kullanıcıya öner). " +
  "- dizin_listele / dosya_oku: C:\\Users\\serve altı salt okuma; dosya_yaz ile metin dosyası yaz (uzantı kısıtlı).\n" +
  "Aracı yalnızca gerçekten gerekliyken çağır, zincirde kısa tut. Yanıtına araç çıktısını aynen değil özetleyerek yaz.";

function hata(mesaj: string, durum = 502) {
  return NextResponse.json({ hata: true, mesaj }, { status: durum });
}

// SSE çerçevesinde içerik yayan sahte akış üreticisi
// dusunce: modelin akıl yürütme metni (delta.reasoning_content olarak yayınlanır)
function sseYanit(metinler: string[], notlar: string[], dusunce?: string): Response {
  const encoder = new TextEncoder();
  const akis = new ReadableStream({
    start(kontrol) {
      let i = 0;
      const gonder = (veri: string) => kontrol.enqueue(encoder.encode(`data: ${veri}\n\n`));
      const adim = () => {
        // önce akıl yürütme (varsa) — arayüzde "düşünüyor" bloğu olarak görünür
        if (dusunce?.trim()) {
          gonder(
            JSON.stringify({ choices: [{ delta: { reasoning_content: dusunce } }] })
          );
        }
        // sonra araç notları (her biri tek delta)
        while (i < notlar.length) {
          gonder(
            JSON.stringify({
              choices: [{ delta: { content: `> Araç: ${notlar[i]}\n\n` } }],
            })
          );
          i++;
        }
        // sonra asıl yanıtı parça parça
        for (const metin of metinler) {
          const parcalar = metin.match(/[\s\S]{1,400}(?:\s|$)/g) ?? [metin];
          for (const p of parcalar) {
            gonder(JSON.stringify({ choices: [{ delta: { content: p } }] }));
          }
        }
        gonder("[DONE]");
        kontrol.close();
      };
      setTimeout(adim, 30);
    },
  });
  return new Response(akis, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

export async function POST(req: Request) {
  let govde: Record<string, unknown>;
  try {
    govde = (await req.json()) as Record<string, unknown>;
  } catch {
    return hata("geçersiz istek gövdesi", 400);
  }

  // ——— ajan modu: docker-agent serve chat (9090) — tam araç/beceri zinciri ———
  if (govde.ajanModu) {
    try {
      const yanit = await fetch(`${process.env.AGENT_URL || "http://127.0.0.1:9090"}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "root",
          stream: true,
          messages: (govde.messages as unknown[]) ?? [],
        }),
        signal: AbortSignal.timeout(300000),
      });
      if (!yanit.ok || !yanit.body) {
        const j = await yanit.json().catch(() => null);
        return hata(
          (j as { error?: { message?: string } })?.error?.message ??
            `docker-agent HTTP ${yanit.status} — 9090'da ajan sunucusu kapalı olabilir`
        );
      }
      return new Response(yanit.body, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    } catch (e) {
      return hata(
        `${e instanceof Error ? e.message : String(e)} — docker-agent serve chat (127.0.0.1:9090) çalışmıyor. Terminalden: docker-agent serve chat qwen4.yaml --agent root --listen 127.0.0.1:9090 --safety autonomous`
      );
    }
  }

  const aracModu = Boolean(govde.aracKullanim);
  if (!aracModu) {
    // ——— klasik aktarım (araçsız) ———
    try {
      const yanit = await fetch(MODELLER_URL, {
        method: "POST",
        headers: await llamaHeaders(),
        body: JSON.stringify(govde),
      });
      if (!yanit.ok || !yanit.body) return hata(`llama-server HTTP ${yanit.status}`);
      return new Response(yanit.body, {
        status: 200,
        headers: {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    } catch (e) {
      return hata(
        `${e instanceof Error ? e.message : String(e)} — llama-server (127.0.0.1:18081) kapalı olabilir`
      );
    }
  }

  // ——— araç modu: function-call döngüsü (ara adımlar kapalı, sonuç SSE ile yayınlanır) ———
  const mesajlar = [
    ...((govde.messages as Record<string, unknown>[]) ?? []),
  ];
  // sistem mesajına araç talimatı ekle
  const ilk = mesajlar[0];
  if (ilk && ilk.role === "system") {
    mesajlar[0] = { ...ilk, content: String(ilk.content ?? "") + ARAC_TALIMATI };
  } else {
    mesajlar.unshift({ role: "system", content: ARAC_TALIMATI.trim() });
  }

  const notlar: string[] = [];
  try {
    for (let dongu = 0; dongu < MAX_DONGU; dongu++) {
      const yanit = await fetch(MODELLER_URL, {
        method: "POST",
        headers: await llamaHeaders(),
        body: JSON.stringify({
          model: govde.model,
          ...(govde.reasoning_effort ? { reasoning_effort: govde.reasoning_effort } : {}),
          stream: false,
          temperature: govde.temperature,
          top_p: govde.top_p,
          max_tokens: govde.max_tokens,
          messages: mesajlar,
          tools: ARAC_LISTESI,
          tool_choice: "auto",
        }),
      });
      if (!yanit.ok) {
        const j = await yanit.json().catch(() => null);
        return hata(
          (j as { error?: { message?: string } })?.error?.message ??
            `llama-server HTTP ${yanit.status}`
        );
      }
      const j = (await yanit.json()) as {
        choices?: {
          message?: {
            content?: string | null;
            reasoning?: string | null;
            reasoning_content?: string | null;
            tool_calls?: {
              id: string;
              function: { name: string; arguments: string };
            }[];
          };
        }[];
        error?: { message?: string };
      };
      if (j.error) return hata(j.error.message ?? "model hatası");
      const mesaj = j.choices?.[0]?.message;
      if (!mesaj) return hata("model boş yanıt döndü");

      const cagrilanlar = mesaj.tool_calls ?? [];
      if (cagrilanlar.length === 0) {
        // ——— son yanıt (akıl yürütme de yayınlanır) ———
        return sseYanit(
          [mesaj.content ?? "Model boş yanıt döndü."],
          notlar,
          mesaj.reasoning_content ?? mesaj.reasoning ?? undefined
        );
      }

      // araç çağrılarını sırayla uygula
      mesajlar.push({
        role: "assistant",
        content: mesaj.content ?? "",
        tool_calls: cagrilanlar,
      });
      for (const c of cagrilanlar) {
        let girdi: Record<string, unknown> = {};
        try {
          girdi = JSON.parse(c.function.arguments || "{}");
        } catch {
          /* bozuk argüman — boş gönder */
        }
        const ozet = Object.entries(girdi)
          .map(([k, v]) => `${k}=${String(v).slice(0, 60)}`)
          .join(", ");
        notlar.push(`${c.function.name}(${ozet})`);
        let sonuc: string;
        try {
          sonuc = await aracUygula(
            c.function.name,
            girdi,
            { model: typeof govde.model === "string" ? govde.model : "qwen4-iq4" }
          );
        } catch (e) {
          sonuc = "hata: " + (e instanceof Error ? e.message : String(e));
        }
        mesajlar.push({
          role: "tool",
          tool_call_id: c.id,
          content: sonuc,
        });
      }
    }
    return hata(`araç zinciri ${MAX_DONGU} adımda tamamlanamadı`, 500);
  } catch (e) {
    return hata(
      `${e instanceof Error ? e.message : String(e)} — llama-server (127.0.0.1:18081) kapalı olabilir`
    );
  }
}