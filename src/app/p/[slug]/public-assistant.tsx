"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, MessageCircleQuestion, Send, User } from "lucide-react";
import { answerQuestion, PUBLIC_SUGGESTIONS, type BotFacts } from "@/lib/ai/faq-bot";
import { cn } from "@/lib/format";

type Msg = { role: "user" | "bot"; text: string };

/**
 * Public "Committee Assistant": answers common questions right in the browser
 * from facts that are already public on this page (no names, no payments).
 */
export function PublicAssistant({ facts }: { facts: BotFacts }) {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "bot", text: `Assalam o Alaikum! 👋 Main ${facts.committeeName} ka assistant hoon. Neeche se koi sawal chunein ya apna sawal likhein.` },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  function ask(text: string) {
    const q = text.trim();
    if (!q || typing) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      setMessages((m) => [...m, { role: "bot", text: answerQuestion(q, facts) }]);
      setTyping(false);
    }, 450);
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 bg-gradient-to-r from-brand-700 to-brand-900 px-5 py-4 text-white">
        <div className="grid size-10 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20">
          <MessageCircleQuestion className="size-5 text-gold-300" />
        </div>
        <div>
          <h2 className="font-bold">Committee Assistant</h2>
          <p className="text-xs text-emerald-100/80">Agli BC, dates aur rules ke baare mein poochein</p>
        </div>
      </div>

      <div ref={boxRef} className="max-h-[340px] min-h-[180px] space-y-3 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-2", m.role === "user" && "flex-row-reverse")}>
            <div className={cn("grid size-8 shrink-0 place-items-center rounded-full", m.role === "user" ? "bg-slate-200 dark:bg-slate-700" : "bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200")}>
              {m.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
            </div>
            <div className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm", m.role === "user" ? "bg-brand-600 text-white" : "bg-slate-100 dark:bg-slate-800")}>{m.text}</div>
          </div>
        ))}
        {typing && <p className="pl-10 text-xs text-slate-500">Likh raha hoon…</p>}
      </div>

      <div className="border-t border-slate-100 p-4 dark:border-slate-800">
        <div className="flex flex-wrap gap-2">
          {PUBLIC_SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => ask(s)} disabled={typing} className="rounded-full border border-slate-200 px-3 py-1 text-xs hover:border-brand-300 hover:bg-brand-50 dark:border-slate-700 dark:hover:bg-slate-800">
              {s}
            </button>
          ))}
        </div>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
        >
          <input className="input flex-1" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Apna sawal likhein…" maxLength={200} aria-label="Your question" />
          <button className="btn btn-primary" type="submit" disabled={typing || !input.trim()}>
            <Send className="size-4" />
          </button>
        </form>
        <p className="mt-2 text-[11px] text-slate-400">Sirf public maloomat. Naam, phone numbers aur payments private hain.</p>
      </div>
    </section>
  );
}
