// Turns committee data into BotFacts for the rule-based assistant.
// adminBotFacts → everything the admin may see.
// publicBotFacts → only what the public page already shows.

import { monthLabel } from "../dates";
import type { MemberSummary, ScheduleRow, Settings } from "../types";
import type { PublicCommittee } from "../public-data";
import type { BotFacts, BotMonth } from "./faq-bot";
import type { ChatFacts } from "./context";
import type { MemberRisk } from "../ml/risk";

export function adminBotFacts(input: {
  settings: Settings;
  schedules: ScheduleRow[];
  members: MemberSummary[];
  risks: MemberRisk[];
  facts: ChatFacts;
  today: string;
}): BotFacts {
  const { settings, schedules, members, risks, facts, today } = input;
  const lucky = settings.winner_selection === "lucky_draw";
  const months: BotMonth[] = schedules.map((s) => {
    let status: BotMonth["status"];
    if (s.reserve_status === "given") status = "reserve_used";
    else if (s.reserve_status === "reserved") status = "reserved";
    else if (s.is_announced) status = s.phase === "upcoming" ? "hidden" : "won";
    else if (s.winner_slot && !lucky) status = "planned";
    else status = lucky ? "draw" : "tba";
    return {
      n: s.month_number,
      label: monthLabel(s.period_month),
      dueDate: s.due_date,
      phase: s.phase,
      winner: s.winner_slot,
      status,
      announcedAt: s.announced_at,
      paidCount: s.paid_count,
      memberCount: s.member_count,
    };
  });
  return {
    audience: "admin",
    committeeName: settings.committee_name,
    currency: settings.currency,
    monthly: settings.monthly_contribution,
    payout: settings.payout_amount,
    today,
    lucky,
    dueDay: settings.payment_due_day,
    drawDay: settings.winner_announcement_day,
    slots: members.filter((m) => m.is_active).map((m) => m.slot_code).sort(),
    months,
    private: {
      paidSlots: facts.paidSlots,
      partialSlots: facts.partialSlots,
      unpaidSlots: facts.unpaidSlots,
      overdueSlots: facts.overdueSlots,
      currentCollected: facts.currentMonth?.collected ?? 0,
      currentExpected: facts.currentMonth?.expected ?? 0,
      totalCollected: facts.totalCollected,
      perSlot: Object.fromEntries(members.map((m) => [m.slot_code, { contributed: m.total_contributed, status: m.current_status }])),
      risks: risks.map((r) => ({ slot: r.slot, level: r.level, percent: Math.round(r.probability * 100), reasons: r.reasons })),
    },
  };
}

/** Public facts: early-drawn future winners stay hidden, no per-member payments. */
export function publicBotFacts(c: PublicCommittee, extra: { dueDay: number | null; drawDay: number | null }): BotFacts {
  const lucky = c.winner_selection === "lucky_draw";
  const months: BotMonth[] = c.months.map((m) => {
    const revealed = m.is_announced && m.phase !== "upcoming";
    let status: BotMonth["status"];
    if (revealed) status = "won";
    else if (m.is_announced) status = "hidden";
    else if (m.reserved) status = m.reserve_used ? "reserve_used" : "reserved";
    else if (lucky) status = "draw";
    else status = m.winner_slot ? "planned" : "tba";
    return {
      n: m.month_number,
      label: monthLabel(m.period_month),
      dueDate: m.due_date,
      phase: m.phase,
      winner: status === "won" || status === "planned" ? m.winner_slot : null,
      status,
      announcedAt: revealed ? m.announced_at : null,
      paidCount: m.paid_count,
      memberCount: m.member_count,
    };
  });
  return {
    audience: "public",
    committeeName: c.name,
    currency: c.currency,
    monthly: c.monthly_contribution,
    payout: c.payout_amount,
    today: c.today,
    lucky,
    dueDay: extra.dueDay,
    drawDay: extra.drawDay,
    slots: [...c.slots].sort(),
    months,
  };
}
