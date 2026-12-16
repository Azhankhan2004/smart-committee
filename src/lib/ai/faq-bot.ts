// ------------------------------------------------------------------
// Committee Assistant — rule-based question answering (NLP-lite).
//
// Works without any API key. It:
//   1. normalises the question (lower case, common Roman-Urdu spellings),
//   2. detects the INTENT (what is being asked) with keyword rules,
//   3. extracts ENTITIES (a slot letter like "E", a month like "March" / "month 5"),
//   4. builds the answer from the committee facts.
// The same engine runs for admins (full facts) and on the public page
// (only facts that are already public — no names, no per-member payments,
// and early-drawn future winners stay secret).
// ------------------------------------------------------------------

import { formatDate } from "../dates";
import { formatMoney } from "../format";

export type BotMonth = {
  n: number;
  label: string; // "January 2027"
  dueDate: string;
  phase: "past" | "current" | "upcoming";
  /** Winner slot if this audience may see it, else null. */
  winner: string | null;
  /** won = winner known · hidden = drawn early, secret until month starts · reserved / reserve_used · draw = lucky draw pending · planned = fixed order, not yet announced · tba */
  status: "won" | "hidden" | "reserved" | "reserve_used" | "draw" | "planned" | "tba";
  announcedAt: string | null;
  paidCount: number;
  memberCount: number;
};

export type BotPrivate = {
  paidSlots: string[];
  partialSlots: string[];
  unpaidSlots: string[];
  overdueSlots: string[];
  currentCollected: number;
  currentExpected: number;
  totalCollected: number;
  perSlot: Record<string, { contributed: number; status: string | null }>;
  risks: { slot: string; level: "low" | "medium" | "high"; percent: number; reasons: string[] }[];
};

export type BotFacts = {
  audience: "admin" | "public";
  committeeName: string;
  currency: string;
  monthly: number;
  payout: number;
  today: string;
  lucky: boolean;
  dueDay: number | null;
  drawDay: number | null;
  slots: string[];
  months: BotMonth[];
  private?: BotPrivate;
};

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH_ALIASES: Record<string, number> = { jan: 0, feb: 1, mar: 2, apr: 3, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };

function norm(q: string): string {
  return ` ${q.toLowerCase().replace(/[?!.,،؟]/g, " ").replace(/\s+/g, " ").trim()} `;
}
const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

function ordinal(d: number): string {
  return `${d} tareekh`;
}

export function findSlot(q: string, slots: string[]): string | null {
  const m = q.match(/\bslot\s*([a-z])\b/) ?? q.match(/\b([a-z])\s+(?:ka|ki|ke|ne|ko|kab|wala|wali|member)\b/);
  if (!m) return null;
  const s = m[1].toUpperCase();
  return slots.includes(s) ? s : null;
}

export function findMonth(q: string, months: BotMonth[]): BotMonth | null {
  const num = q.match(/\b(?:month|mahina|mahine|m)\s*(\d{1,2})\b/);
  if (num) return months.find((m) => m.n === Number(num[1])) ?? null;
  for (let i = 0; i < 12; i++) {
    const names = [MONTHS[i], ...Object.entries(MONTH_ALIASES).filter(([, v]) => v === i).map(([k]) => k)];
    if (names.some((n) => new RegExp(`\\b${n}\\b`).test(q))) {
      const year = q.match(/\b(20\d{2})\b/)?.[1];
      const cand = months.filter((m) => m.label.toLowerCase().startsWith(MONTHS[i]) && (!year || m.label.endsWith(year)));
      // prefer the nearest one that is not in the past
      return cand.find((m) => m.phase !== "past") ?? cand[0] ?? null;
    }
  }
  return null;
}

function winnerText(m: BotMonth, f: BotFacts): string {
  switch (m.status) {
    case "won":
      return `Slot ${m.winner}`;
    case "hidden":
      return f.audience === "admin" && m.winner ? `Slot ${m.winner} (draw ho chuka, public par 1 ${m.label} ko reveal hoga)` : `draw ho chuka hai — naam 1 ${m.label} ko reveal hoga 🤫`;
    case "reserved":
      return "ye mahina financial support ke liye reserve hai (is mahine draw nahi)";
    case "reserve_used":
      return "reserve (support) ke liye istemal hua";
    case "draw":
      return "abhi decide nahi hua — lucky draw se niklega 🎲";
    case "planned":
      return m.winner ? `Slot ${m.winner} (fixed order ke mutabiq)` : "abhi decide nahi hua";
    default:
      return "abhi decide nahi hua";
  }
}

function current(f: BotFacts) {
  return f.months.find((m) => m.phase === "current") ?? null;
}
function next(f: BotFacts) {
  const c = current(f);
  return c ? f.months.find((m) => m.n === c.n + 1) ?? null : f.months.find((m) => m.phase === "upcoming") ?? null;
}

function drawWhen(f: BotFacts, m: BotMonth | null): string {
  const parts: string[] = [];
  if (f.drawDay) parts.push(`Committee ke rule ke mutabiq winner har mahine ki ${ordinal(f.drawDay)} ko announce hota hai${f.lucky ? " (lucky draw)" : ""}.`);
  if (m) parts.push(`Agla draw: Month ${m.n} — ${m.label}${f.drawDay ? ` (${f.drawDay} ${m.label} ke aas paas)` : ""}.`);
  const last = [...f.months].reverse().find((x) => x.announcedAt && (x.status === "won" || f.audience === "admin"));
  if (last?.announcedAt) parts.push(`Pichla announcement: ${formatDate(last.announcedAt.slice(0, 10))} (Month ${last.n}).`);
  parts.push(`Jeetne wale ko ${formatMoney(f.payout, f.currency)} milte hain — paisa committee admin winner ko deta hai.`);
  return parts.join("\n");
}

export const PUBLIC_SUGGESTIONS = [
  "Agli BC kis ki hai?",
  "BC kab milti hai?",
  "Payment ki last date kya hai?",
  "Kaun kaun jeet chuka hai?",
  "Slot E ka number kab aayega?",
  "Committee kab khatam hogi?",
];

export const ADMIN_SUGGESTIONS = [
  "Is mahine kis kis ne pay nahi kiya?",
  "Kitna paisa jama hua hai?",
  "Agli BC kis ki hai?",
  "Kaun se members late kar sakte hain?",
  "Slot E ka status batao",
  "Kaun abhi tak nahi jeeta?",
];

export function answerQuestion(question: string, f: BotFacts): string {
  const q = norm(question);
  const money = (n: number) => formatMoney(n, f.currency);
  const list = (a: string[]) => (a.length ? a.map((s) => `Slot ${s}`).join(", ") : "koi nahi");
  const cur = current(f);
  const nxt = next(f);
  const isAdmin = f.audience === "admin" && !!f.private;
  const revealedWinners = f.months.filter((m) => m.status === "won" && m.winner);

  // 1. greeting
  if (/^\s*(salam|assalam|aoa|hi|hello|hey|asalam|slam)\b/.test(q) && q.trim().split(" ").length <= 4) {
    return `Wa Alaikum Assalam! 👋 Main ${f.committeeName} ka assistant hoon. Mujh se poochein: agli BC kis ki hai, BC kab milti hai, payment ki last date, ya kisi slot ka status.`;
  }

  // 2. risk (admin only)
  if (has(q, ["risk", "late kar", "late ho", "default", "dair", "der se", "late pay"])) {
    if (!isAdmin) return "Ye maloomat sirf committee admin ke liye hai.";
    const hi = f.private!.risks.filter((r) => r.level === "high");
    const md = f.private!.risks.filter((r) => r.level === "medium");
    const top = f.private!.risks.slice(0, 3).map((r) => `Slot ${r.slot} ${r.percent}%`).join(", ");
    return `ML prediction (sirf andaza hai, pakki baat nahi):\n• High risk: ${list(hi.map((r) => r.slot))}\n• Medium risk: ${list(md.map((r) => r.slot))}\n• Sab se zyada chance: ${top || "—"}\nTip: high/medium wale members ko reminder 2–3 din pehle bhej dein.`;
  }

  // 3. a specific slot
  const slot = findSlot(q, f.slots);
  if (slot) {
    const won = f.months.find((m) => m.winner === slot && (m.status === "won" || (isAdmin && m.status !== "tba")));
    const lines = [`Slot ${slot}:`];
    if (won && won.status === "won") lines.push(`🏆 Month ${won.n} (${won.label}) mein committee jeet chuka hai.`);
    else if (won && isAdmin) lines.push(`Month ${won.n} (${won.label}) ka winner hai — ${winnerText(won, f)}.`);
    else if (!f.lucky) {
      const planned = f.months.find((m) => m.winner === slot);
      lines.push(planned ? `Number Month ${planned.n} (${planned.label}) mein aayega.` : "Abhi tak number tay nahi hua.");
    } else lines.push(`Abhi tak nahi jeeta. Winners lucky draw se nikalte hain, is liye number pehle se maloom nahi hota 🎲 — har draw mein chance hai.`);
    if (isAdmin) {
      const p = f.private!.perSlot[slot];
      const st = p?.status ? { paid: "Paid ✅", partially_paid: "Partially paid", pending: "Abhi pay nahi kiya", overdue: "Overdue ⚠️" }[p.status] ?? p.status : "—";
      lines.push(`Is mahine: ${st}. Ab tak total jama: ${money(p?.contributed ?? 0)}.`);
      const r = f.private!.risks.find((x) => x.slot === slot);
      if (r) lines.push(`ML risk: ${r.level} (${r.percent}%) — ${r.reasons.join(", ")}.`);
    }
    return lines.join("\n");
  }

  // 4. a specific month
  const month = findMonth(q, f.months);
  if (month && !has(q, ["due", "last date", "jama karwa", "deadline"])) {
    return `Month ${month.n} (${month.label}) ka winner: ${winnerText(month, f)}.${month.phase !== "upcoming" ? `\nPayments: ${month.paidCount} / ${month.memberCount} members ne pay kiya.` : ""}`;
  }

  // 5. when is the BC given / draw date
  const asksWhen = has(q, [" kab ", "date", "tareekh", "tarikh", " when ", "kis din", "kitni tareekh"]);
  const aboutBc = has(q, [" bc", "committee", "draw", "winner", "payout", "milti", "milegi", "milta", "nikal", "distribute", "announce"]);
  const aboutDue = has(q, ["due", "last date", "jama", "payment", "pay kar", "deadline", "kab tak", "paisay", "paise de"]);
  if (has(q, ["khatam", "end ho", "finish", "kab tak chal", "kitne mahine", "remaining", "baqi mahine", "baki mahine"])) {
    const last = f.months.at(-1);
    const left = f.months.filter((m) => m.phase === "upcoming").length;
    return `Committee total ${f.months.length} mahine ki hai.${cur ? ` Abhi Month ${cur.n} (${cur.label}) chal raha hai.` : ""}\n${left} mahine baqi hain. Aakhri mahina: ${last ? last.label : "—"}.`;
  }
  if (asksWhen && aboutDue && !has(q, ["milti", "milegi", "milta", "draw", "winner", "nikal"])) {
    const target = cur && cur.dueDate >= f.today ? cur : nxt ?? cur;
    return `Payment ${money(f.monthly)} har mahine${f.dueDay ? ` ki ${ordinal(f.dueDay)} tak` : ""} jama karwani hoti hai.${target ? `\nAgli last date: ${formatDate(target.dueDate)} (Month ${target.n}).` : ""}`;
  }
  if (asksWhen && aboutBc) return drawWhen(f, nxt);

  // 6. next / this month's winner
  if (has(q, ["agli", "agla", "agle", "next", "aglay", "agli bc"])) {
    if (!nxt) return "Committee ke saare mahine poore ho chuke hain.";
    const when = f.drawDay && (nxt.status === "draw" || nxt.status === "tba") ? `\nWinner ${f.drawDay} ${nxt.label} ke aas paas announce hoga.` : "";
    return `Agli BC: Month ${nxt.n} (${nxt.label}) — ${winnerText(nxt, f)}.${when}`;
  }
  const aboutPaying = has(q, [" pay", "paid", "jama", "diya", "diye", "unpaid", "overdue", "pending"]);
  if (!aboutPaying && has(q, ["is mahine", "is month", "this month", "current", "abhi ka", "iss mahine"]) && has(q, ["winner", "jeet", " bc", "committee", "nikl", "kis ki", "kiski"])) {
    return cur ? `Is mahine (Month ${cur.n}, ${cur.label}) ka winner: ${winnerText(cur, f)}.` : "Abhi koi mahina chal nahi raha.";
  }

  // 7. who has won / who has not
  if (has(q, ["nahi jeet", "nahin jeet", "not won", "baqi kaun", "baki kaun", "reh gaye", "remaining member", "abhi tak nahi"])) {
    const wonSet = new Set(revealedWinners.map((m) => m.winner!));
    const hiddenCount = f.months.filter((m) => m.status === "hidden").length;
    const left = f.slots.filter((s) => !wonSet.has(s));
    return `Jinhon ne abhi tak BC nahi li (${left.length}): ${list(left)}.${hiddenCount ? `\n(${hiddenCount} draw pehle ho chuke hain jin ke naam abhi reveal hone hain.)` : ""}`;
  }
  if (has(q, ["jeet chuk", "kaun kaun jeet", "who won", "winners", "jeete", "jeeta", "jita"])) {
    if (!revealedWinners.length) return "Abhi tak koi winner announce nahi hua.";
    return `Ab tak ke winners (${revealedWinners.length}):\n${revealedWinners.map((m) => `• Month ${m.n} (${m.label}): Slot ${m.winner}`).join("\n")}`;
  }
  if (has(q, ["winner", "kis ki bc", "kiski bc", "kis ki committee", "kiski committee", "bc kis"])) {
    return cur ? `Is mahine (Month ${cur.n}) ka winner: ${winnerText(cur, f)}.${nxt ? `\nAgle mahine (${nxt.label}): ${winnerText(nxt, f)}.` : ""}` : "Abhi koi mahina chal nahi raha.";
  }

  // 9. money
  if (has(q, ["milenge", "milega", "milte hain", "payout", "kitni bc", "amount", "kitne ki bc", "kitne ki committee"])) {
    return `Har mahine ek member ko ${money(f.payout)} milte hain. Har member ${money(f.monthly)} mahana deta hai (${f.slots.length} members).`;
  }
  if (has(q, ["collect", "kitna paisa", "kitne paise", "total", "jama hua", "kitni raqam"])) {
    if (!isAdmin) return cur ? `Is mahine ${cur.paidCount} / ${cur.memberCount} members ne pay kiya hai. Har member ${money(f.monthly)} deta hai.` : `Har member ${money(f.monthly)} deta hai.`;
    const p = f.private!;
    return `Is mahine ${money(p.currentCollected)} jama hua hai, ${money(p.currentExpected)} mein se.\nShuru se ab tak total: ${money(p.totalCollected)}.`;
  }

  // 8. payments: who paid
  if (has(q, ["pay", "paid", "jama", "diya", "diye", "baqi", "baki", "pending", "unpaid", "overdue", "kis ne"])) {
    if (!cur) return "Abhi koi mahina chal nahi raha.";
    if (!isAdmin) return `Month ${cur.n} (${cur.label}): ${cur.paidCount} / ${cur.memberCount} members ne pay kar diya hai.\nKis ne pay kiya ye private hai — sirf admin dekh sakta hai.`;
    const p = f.private!;
    return `Month ${cur.n} (${cur.label}):\n• Paid: ${list(p.paidSlots)}\n• Partially paid: ${list(p.partialSlots)}\n• Abhi pay nahi kiya: ${list(p.unpaidSlots)}\n• Overdue: ${list(p.overdueSlots)}`;
  }


  // 10. reserve
  if (has(q, ["reserve", "support", "madad", "help fund"])) {
    const r = f.months.filter((m) => m.status === "reserved" || m.status === "reserve_used");
    return r.length
      ? `Reserve mahine: ${r.map((m) => `Month ${m.n} (${m.label})`).join(", ")}.\nReserve mahine mein draw nahi hota; us mahine ki raqam kisi zarooratmand member ki madad ke liye rakhi jati hai.`
      : "Abhi koi mahina reserve nahi hai.";
  }

  // 11. rules / how it works
  if (has(q, ["rule", "kaise kaam", "how does", "how it works", "kya hai", "lucky draw kaise", "draw kaise", "samjhao", "explain"])) {
    return `${f.committeeName} ke rules:\n• ${f.slots.length} members, har member ${money(f.monthly)} mahana deta hai${f.dueDay ? ` (${ordinal(f.dueDay)} tak)` : ""}.\n• Har mahine ek member ko ${money(f.payout)} milte hain.\n• ${f.lucky ? "Winner lucky draw se nikalta hai — sirf wo members jo abhi tak nahi jeete." : "Winners ek tay shuda order mein aate hain."}\n• Total ${f.months.length} mahine; har member ko ek dafa BC milti hai.`;
  }

  return `Maaf kijiye, ye sawal mujhe samajh nahi aaya. Aap ye pooch sakte hain:\n• ${(isAdmin ? ADMIN_SUGGESTIONS : PUBLIC_SUGGESTIONS).join("\n• ")}`;
}
