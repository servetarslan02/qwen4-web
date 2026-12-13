import { NextResponse } from "next/server";
import { LLAMA_URL } from "../../../lib/paths";

// 18081 sağlık kontrolünü sunucu tarafından doğrula (CORS engeline takılmaz)
export async function GET() {
  try {
    const yanit = await fetch(`${LLAMA_URL}/health`, { cache: "no-store" });
    return NextResponse.json(
      { ayakta: yanit.ok, durum: yanit.ok ? "hazir" : "kapali" },
      { status: yanit.ok ? 200 : 503 }
    );
  } catch {
    return NextResponse.json({ ayakta: false, durum: "kapali" }, { status: 503 });
  }
}