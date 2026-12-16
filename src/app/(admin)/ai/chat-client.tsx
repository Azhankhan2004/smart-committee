"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, Send, User } from "lucide-react";
import { cn } from "@/lib/format";

type Msg = { role: "user" | "assistant"; content: string; source?: string };

const SUGGESTIONS = [
  "Is mahine kis kis ne pay nahi kiya?",
  "Kitna paisa jama hua hai?",
  "Agle mahine ka winner kaun hai?",
  "Kaun se members late kar sakte hain?",
];

export function ChatClient({ geminiReady }: { geminiReady: boolean }) {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: "Assalam o Alaikum! Main Committee Assistant hoon. Committee ke baare mein kuch bhi poochein (English ya Roman Urdu mein)." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next = [...messages, { role: "user" as const, content: q }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // the first greeting is ours, not part of the real conversation
        body: JSON.stringify({ messages: next.slice(1).map(({ role, content }) => ({ role, content })) }),
      });
      const data = (await res.json().catch(() => null)) as { answer?: string; error?: string; source?: string; note?: string } | null;
      const answer = data?.answer ?? data?.error ?? "Kuch masla aa gaya. Page reload karke dobara try karein.";
      setMessages((m) => [...m, { role: "assistant", content: data?.note ? `${answer}\n\n(${data.note})` : answer, source: data?.source }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Internet ya server ka masla hai. Dobara try karein." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col">
      <div className="max-h-[420px] min-h-[260px] space-y-3 overflow-y-auto pr-1">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-2", m.role === "user" && "flex-row-reverse")}>
            <div className={cn("grid size-8 shrink-0 place-items-center rounded-full", m.role === "user" ? "bg-slate-200 dark:bg-slate-700" : "bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200")}>
              {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
            </div>
            <div className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm", m.role === "user" ? "bg-brand-600 text-white" : "bg-slate-100 dark:bg-slate-800")}>
              {m.content}
              {m.source && <p className="mt-1 text-[10px] uppercase tracking-wide opacity-60">{m.source === "gemini" ? "AI · Gemini" : "Offline mode"}</p>}
            </div>
          </div>
        ))}
        {busy && <p className="pl-10 text-xs text-slate-500">Soch raha hoon…</p>}
        <div ref={endRef} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" className="rounded-full border border-slate-200 px-3 py-1 text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800" onClick={() => send(s)} disabled={busy}>
            {s}
          </button>
        ))}
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Apna sawal likhein…" maxLength={500} aria-label="Your question" />
        <button className="btn btn-primary" type="submit" disabled={busy || !input.trim()}>
          <Send className="size-4" /> Send
        </button>
      </form>
      {!geminiReady && (
        <p className="mt-2 text-xs text-slate-500">
          Gemini API key set nahi hai, is liye bot abhi “Offline mode” mein simple jawab de raha hai. Key lagane ka tareeqa: docs/AI_SETUP.md
        </p>
      )}
    </div>
  );
}
