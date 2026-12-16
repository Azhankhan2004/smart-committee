import "server-only";

export type ChatTurn = { role: "user" | "assistant"; content: string };

const DEFAULT_MODEL = "gemini-3.5-flash";

/**
 * Calls Google's Gemini API (REST, no extra package needed).
 * The API key stays on the server (GEMINI_API_KEY) and is never sent to the browser.
 */
export async function askGemini(system: string, turns: ChatTurn[]): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set.");
  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: turns.map((t) => ({ role: t.role === "assistant" ? "model" : "user", parts: [{ text: t.content }] })),
      generationConfig: { temperature: 0.3, maxOutputTokens: 800 },
    }),
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });

  const json = (await res.json().catch(() => null)) as {
    error?: { message?: string };
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  } | null;
  if (!res.ok) throw new Error(json?.error?.message ?? `Gemini error ${res.status}`);
  const text = (json?.candidates?.[0]?.content?.parts ?? [])
    .filter((p) => !p.thought && p.text)
    .map((p) => p.text)
    .join("")
    .trim();
  if (!text) throw new Error("Gemini returned an empty answer.");
  return text;
}
