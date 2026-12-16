// ------------------------------------------------------------------
// Offline answers: a simple keyword-based bot used when no Gemini API
// key is set (or the AI service is down), so the chat never breaks.
// ------------------------------------------------------------------

import { formatMoney } from "../format";
import type { ChatFacts } from "./context";

const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

export function offlineAnswer(question: string, f: ChatFacts): string {
  const q = question.toLowerCase();
  const m = (n: number) => formatMoney(n, f.currency);
  const list = (a: string[]) => (a.length ? a.map((s) => `Slot ${s}`).join(", ") : "koi nahi");

  if (has(q, ["risk", "late", "default", "dair", "der"])) {
    const high = f.risks.filter((r) => r.level === "high");
    const med = f.risks.filter((r) => r.level === "medium");
    return `ML prediction (sirf andaza hai, pakki baat nahi):\n• High risk: ${list(high.map((r) => r.slot))}\n• Medium risk: ${list(med.map((r) => r.slot))}\nDetails ke liye AI Insights page par risk table dekhein.`;
  }
  if (has(q, ["winner", "jeet", "jeeta", "jita", "draw", "nikla", "nikli"])) {
    const cur = f.currentWinner ? `Slot ${f.currentWinner}` : "abhi decide nahi hua";
    const next = f.nextWinner ? (f.nextWinner.reserved ? "reserved (financial support)" : f.nextWinner.slot ? `Slot ${f.nextWinner.slot}` : "abhi decide nahi hua") : "koi aur month nahi";
    return `Is mahine ka winner: ${cur}.\nAgle mahine (${f.nextWinner?.label ?? "—"}) ka winner: ${next}.`;
  }
  if (has(q, ["collect", "kitna", "kitne paise", "total", "jama hua", "amount"])) {
    const c = f.currentMonth;
    return c
      ? `Month ${c.number} (${c.label}) mein ${m(c.collected)} jama hua hai, ${m(c.expected)} mein se.\nShuru se ab tak total: ${m(f.totalCollected)}.`
      : `Ab tak total ${m(f.totalCollected)} jama hua hai.`;
  }
  if (has(q, ["pay", "paid", "jama", "diya", "diye", "baqi", "baki", "pending", "unpaid", "overdue"])) {
    if (!f.currentMonth) return "Abhi koi chalta hua mahina nahi hai.";
    return `Month ${f.currentMonth.number} (${f.currentMonth.label}):\n• Paid: ${list(f.paidSlots)}\n• Partially paid: ${list(f.partialSlots)}\n• Abhi pay nahi kiya: ${list(f.unpaidSlots)}\n• Overdue: ${list(f.overdueSlots)}`;
  }
  if (has(q, ["rule", "kitni", "monthly", "mahana", "har mahine"])) {
    return `Har member ${m(f.monthly)} har mahine deta hai. Har mahine ek member ko ${m(f.payout)} milte hain. Total ${f.totalMonths} mahine.`;
  }
  return "Main in sawalon ka jawab de sakta hoon:\n• Is mahine kis ne pay kiya / kis ne nahi?\n• Kitna paisa jama hua?\n• Is mahine / agle mahine ka winner kaun hai?\n• Kaun se members late kar sakte hain (risk)?";
}
