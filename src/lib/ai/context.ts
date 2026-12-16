// ------------------------------------------------------------------
// Builds the "fact sheet" the chatbot answers from.
// PRIVACY: only slot letters (A, B, C…) are used — never real names or
// phone numbers — so no family member's personal data leaves the app.
// ------------------------------------------------------------------

import { committeePosition } from "../committee";
import { monthLabel } from "../dates";
import { formatMoney } from "../format";
import type { RiskLevel } from "../ml/risk";
import type { MemberSummary, PaymentRow, ScheduleRow, Settings } from "../types";

export type ChatFacts = {
  committeeName: string;
  currency: string;
  today: string;
  monthly: number;
  payout: number;
  totalMonths: number;
  currentMonth: { number: number; label: string; dueDate: string; collected: number; expected: number } | null;
  paidSlots: string[];
  partialSlots: string[];
  unpaidSlots: string[];
  overdueSlots: string[];
  currentWinner: string | null;
  nextWinner: { slot: string | null; label: string; reserved: boolean } | null;
  totalCollected: number;
  winners: { month: number; label: string; slot: string | null; reserved: boolean }[];
  risks: { slot: string; level: RiskLevel; percent: number; reasons: string[] }[];
  activeSlots: string[];
  dueDay: number;
  drawDay: number;
  lucky: boolean;
};

export function buildFacts(input: {
  settings: Settings;
  schedules: ScheduleRow[];
  members: MemberSummary[];
  payments: PaymentRow[];
  risks: { slot: string; level: RiskLevel; probability: number; reasons: string[] }[];
  today: string;
}): ChatFacts {
  const { settings, schedules, members, payments, risks, today } = input;
  const pos = committeePosition(schedules, today);
  const cur = pos.current;
  const curPays = cur ? payments.filter((p) => p.schedule_id === cur.id && p.member_active) : [];
  const by = (s: string) => curPays.filter((p) => p.effective_status === s).map((p) => p.slot_code).sort();

  return {
    committeeName: settings.committee_name,
    currency: settings.currency,
    today,
    monthly: settings.monthly_contribution,
    payout: settings.payout_amount,
    totalMonths: schedules.length,
    currentMonth: cur
      ? { number: cur.month_number, label: monthLabel(cur.period_month), dueDate: cur.due_date, collected: cur.collected_total, expected: cur.expected_total }
      : null,
    paidSlots: by("paid"),
    partialSlots: by("partially_paid"),
    unpaidSlots: by("pending"),
    overdueSlots: by("overdue"),
    currentWinner: cur?.winner_slot ?? null,
    nextWinner: pos.next ? { slot: pos.next.winner_slot, label: monthLabel(pos.next.period_month), reserved: Boolean(pos.next.reserve_status) } : null,
    totalCollected: schedules.reduce((s, m) => s + m.collected_total, 0),
    winners: schedules.map((s) => ({ month: s.month_number, label: monthLabel(s.period_month), slot: s.winner_slot, reserved: Boolean(s.reserve_status) })),
    risks: risks.map((r) => ({ slot: r.slot, level: r.level, percent: Math.round(r.probability * 100), reasons: r.reasons })),
    activeSlots: members.filter((m) => m.is_active).map((m) => m.slot_code).sort(),
    dueDay: settings.payment_due_day,
    drawDay: settings.winner_announcement_day,
    lucky: settings.winner_selection === "lucky_draw",
  };
}

/** The facts as plain text for the AI model. */
export function factsToText(f: ChatFacts): string {
  const m = (n: number) => formatMoney(n, f.currency);
  const list = (a: string[]) => (a.length ? a.join(", ") : "none");
  const lines = [
    `Committee: ${f.committeeName}. Today: ${f.today}.`,
    `Rules: each member pays ${m(f.monthly)} per month; one member receives ${m(f.payout)} each month; ${f.totalMonths} months in total.`,
    `Active members (slots): ${list(f.activeSlots)}.`,
    `Payment is due by day ${f.dueDay} of each month. The winner is announced around day ${f.drawDay} of each month (${f.lucky ? "lucky draw among members who have not won yet" : "fixed order"}). The admin hands the payout to the winner.`,
    `Total collected so far (all months): ${m(f.totalCollected)}.`,
  ];
  if (f.currentMonth) {
    const c = f.currentMonth;
    lines.push(
      `Current month: Month ${c.number} (${c.label}), due date ${c.dueDate}. Collected ${m(c.collected)} of ${m(c.expected)}.`,
      `This month — paid: ${list(f.paidSlots)}; partially paid: ${list(f.partialSlots)}; not paid yet (not late): ${list(f.unpaidSlots)}; overdue: ${list(f.overdueSlots)}.`,
      `This month's winner: ${f.currentWinner ? `Slot ${f.currentWinner}` : "not decided yet"}.`,
    );
  } else {
    lines.push("There is no running month today (committee not started or finished).");
  }
  if (f.nextWinner) lines.push(`Next month (${f.nextWinner.label}) winner: ${f.nextWinner.reserved ? "reserved for financial support" : f.nextWinner.slot ? `Slot ${f.nextWinner.slot}` : "not decided yet"}.`);
  lines.push(
    "Winner schedule: " + f.winners.map((w) => `M${w.month} ${w.label}: ${w.reserved ? "reserved" : w.slot ? `Slot ${w.slot}` : "not decided"}`).join("; ") + ".",
    "ML payment-risk prediction for next payment (logistic regression): " +
      (f.risks.length ? f.risks.map((r) => `Slot ${r.slot} ${r.level} (${r.percent}%: ${r.reasons.join(", ")})`).join("; ") : "no data") +
      ".",
  );
  return lines.join("\n");
}

export const SYSTEM_PROMPT = `You are "Committee Assistant", a helpful assistant inside a family savings-committee (kameti / BC) app.
Rules:
- Answer ONLY from the FACTS below. If the facts do not contain the answer, say you don't have that information.
- Reply in the same language the admin uses: English, Urdu, or Roman Urdu (Urdu written in English letters). Keep replies short and clear.
- Members are identified only by slot letters (Slot A, Slot B…). Never invent names or phone numbers.
- You can only READ data. You cannot record payments, change winners or send messages — tell the admin which page to use instead (Payments, Winners, Lucky draw, Notifications).
- The risk prediction is an estimate from a machine-learning model, not a certainty. Say so when you mention it, and never shame a member.
- Do not give investment or legal advice.`;
