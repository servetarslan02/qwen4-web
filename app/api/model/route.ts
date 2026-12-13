import { NextResponse } from "next/server";
import { llamaHeaders } from "../../../lib/llama";
import { LLAMA_URL } from "../../../lib/paths";

// 18081 llama-server router model yönetimi köprüsü.
// GET  /api/model  → /models (liste + yükleme durumu)
// POST /api/model  → /models/load {"model": "..."} (yüklemeyi başlat)
// llama-server --api-key-file ile açıldığında Authorization: Bearer gerekir.

async function routerHeaders(): Promise<Record<string, string>> {
  return llamaHeaders();
}

export async function GET() {
  try {
    const yanit = await fetch(`${LLAMA_URL}/models`, {
      cache: "no-store",
      headers: await routerHeaders(),
    });
    if (!yanit.ok) {
      return NextResponse.json(
        { hata: true, mesaj: `llama-server HTTP ${yanit.status}` },
        { status: 502 }
      );
    }
    const j = (await yanit.json()) as {
      data?: {
        id: string;
        status?: { value?: string };
        meta?: { n_ctx?: number; ftype?: string };
      }[];
    };
    // sadece preset kök modelleri (hf-repo önbellek girdilerini ele)
    const modeller = (j.data ?? [])
      .filter((m) => m.id.startsWith("qwen4-"))
      .map((m) => ({
        id: m.id,
        durum: m.status?.value ?? "bilinmiyor",
        context: m.meta?.n_ctx ?? null,
        tip: m.meta?.ftype ?? null,
      }));
    return NextResponse.json({ modeller });
  } catch (e) {
    return NextResponse.json(
      {
        hata: true,
        mesaj:
          e instanceof Error
            ? `${e.message} — llama-server (127.0.0.1:18081) kapalı olabilir`
            : String(e),
      },
      { status: 502 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { model } = (await req.json()) as { model?: string };
    if (!model) {
      return NextResponse.json(
        { hata: true, mesaj: "model alanı gerekli" },
        { status: 400 }
      );
    }
    const yanit = await fetch(`${LLAMA_URL}/models/load`, {
      method: "POST",
      headers: await routerHeaders(),
      body: JSON.stringify({ model }),
    });
    const j = await yanit.json().catch(() => null);
    if (!yanit.ok) {
      return NextResponse.json(
        {
          hata: true,
          mesaj:
            (j as { error?: { message?: string } })?.error?.message ??
            `llama-server HTTP ${yanit.status}`,
        },
        { status: 502 }
      );
    }
    return NextResponse.json(j ?? { success: true });
  } catch (e) {
    return NextResponse.json(
      {
        hata: true,
        mesaj:
          e instanceof Error
            ? `${e.message} — llama-server kapalı olabilir`
            : String(e),
      },
      { status: 502 }
    );
  }
}