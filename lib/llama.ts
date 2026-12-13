// llama-server bridge helpers; LLAMA_API_KEY is optional for local unauthenticated servers.

// Use LLAMA_URL to select another local endpoint when needed.
export const LLAMA_URL = process.env.LLAMA_URL || "http://127.0.0.1:18081";

/** /v1/* istekleri için başlıklar (Content-Type + varsa Authorization). */
export async function llamaHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const key = process.env.LLAMA_API_KEY?.trim();
  if (key) headers.Authorization = `Bearer ${key}`;
  return headers;
}