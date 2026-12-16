// ------------------------------------------------------------------
// Feature engineering: turning a member's payment history into numbers
// the ML model can learn from. Only months whose due date has passed
// are used, so the model never "peeks" at the future.
// ------------------------------------------------------------------

import { diffDays } from "../dates";

/** The minimum a payment record needs for ML (works for real and synthetic data). */
export type HistoryItem = {
  required_amount: number;
  amount_paid: number;
  payment_date: string | null;
  due_date: string;
};

export const FEATURE_NAMES = ["lateRate", "avgDaysLate", "partialRate", "hasWon"] as const;

export const FEATURE_LABELS: Record<(typeof FEATURE_NAMES)[number], string> = {
  lateRate: "Late payment rate",
  avgDaysLate: "Average days late",
  partialRate: "Partial payment rate",
  hasWon: "Already won the committee",
};

export type MemberFeatures = {
  /** [lateRate, avgDaysLate (÷30), partialRate, hasWon] */
  vector: number[];
  monthsOfHistory: number;
  lateMonths: number;
  avgDaysLate: number;
};

const MAX_DAYS = 60;

export function computeFeatures(history: HistoryItem[], today: string, hasWon: boolean): MemberFeatures {
  const past = history.filter((h) => h.due_date < today && h.required_amount > 0);
  const n = past.length;
  let late = 0, partial = 0, daysSum = 0;

  for (const h of past) {
    const full = h.amount_paid >= h.required_amount;
    let days = 0;
    if (full && h.payment_date) days = Math.max(0, diffDays(h.payment_date, h.due_date));
    else if (!full) days = Math.max(0, diffDays(today, h.due_date));
    days = Math.min(days, MAX_DAYS);

    if (!full || days > 0) late++;
    if (h.amount_paid > 0 && !full) partial++;
    daysSum += days;
  }

  const avgDays = n ? daysSum / n : 0;
  return {
    vector: n
      ? [late / n, avgDays / 30, partial / n, hasWon ? 1 : 0]
      : [0, 0, 0, hasWon ? 1 : 0],
    monthsOfHistory: n,
    lateMonths: late,
    avgDaysLate: Math.round(avgDays * 10) / 10,
  };
}
