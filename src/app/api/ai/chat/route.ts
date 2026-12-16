import { NextResponse } from "next/server";
import { adminForAction } from "@/lib/auth";
import { factsToText, SYSTEM_PROMPT } from "@/lib/ai/context";
import { askGemini, type ChatTurn } from "@/lib/ai/gemini";
import { loadAiData } from "@/lib/ai/load";
import { answerQuestion } from "@/lib/ai/faq-bot";
import { geminiConfigured, getAiEnabled } from "@/lib/ai/settings";

export const dynamic = "force-dynamic";

const MAX_TURNS = 10;
const MAX_CHARS = 500;

export async function POST(request: Request) {
  let ctx;
  try {
    ctx = await adminForAction(); // only signed-in committee admins
  } catch {
    return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  }
  if (!(await getAiEnabled(ctx.db, ctx.committeeId))) {
    return NextResponse.json({ error: "AI features are switched off in Settings." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { messages?: unknown } | null;
  const raw = Array.isArray(body?.messages) ? body.messages : [];
  const turns: ChatTurn[] = raw
    .filter((m): m is ChatTurn => !!m && typeof m === "object" && ((m as ChatTurn).role === "user" || (m as ChatTurn).role === "assistant") && typeof (m as ChatTurn).content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }))
    .slice(-MAX_TURNS);
  // Gemini needs the conversation to start with the user.
  while (turns.length && turns[0].role !== "user") turns.shift();
  const question = turns.at(-1);
  if (!question || question.role !== "user" || !question.content.trim()) {
    return NextResponse.json({ error: "Please type a question." }, { status: 400 });
  }

  const data = await loadAiData(ctx.db, ctx.committeeId);
  if (!data) return NextResponse.json({ error: "Committee settings are missing." }, { status: 500 });

  if (geminiConfigured()) {
    try {
      const answer = await askGemini(`${SYSTEM_PROMPT}\n\nFACTS:\n${factsToText(data.facts)}`, turns);
      return NextResponse.json({ answer, source: "gemini" });
    } catch (e) {
      console.error("[ai-chat] Gemini failed, using offline answer:", e instanceof Error ? e.message : e);
      return NextResponse.json({ answer: answerQuestion(question.content, data.botFacts), source: "offline", note: "Gemini is not responding, so a simple offline answer was used." });
    }
  }
  return NextResponse.json({ answer: answerQuestion(question.content, data.botFacts), source: "offline" });
}
