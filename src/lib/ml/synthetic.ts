// ------------------------------------------------------------------
// Synthetic (practice) training data.
//
// Our real committee has only 17 members and a few months of history,
// which is far too little to train a model. So we simulate 600 realistic
// committee members with different habits:
//   • reliable  (usually pays on time)
//   • average   (sometimes late)
//   • risky     (often late / partial)
// and a real-world pattern: after a member has WON the committee, the
// chance of paying late goes up (they have already received their money).
// When enough real data exists, the same code can be trained on it.
// ------------------------------------------------------------------

import { addDays } from "../dates";
import { computeFeatures, type HistoryItem } from "./features";
import type { Sample } from "./logistic";
import { seededRandom } from "./random";

const AMOUNT = 10_000;
const WON_BOOST = 0.2;

function monthDue(i: number): string {
  const y = 2024 + Math.floor(i / 12);
  const m = (i % 12) + 1;
  return `${y}-${String(m).padStart(2, "0")}-10`;
}

export function generateSyntheticData(count = 600, seed = 2026): Sample[] {
  const rand = seededRandom(seed);
  const between = (a: number, b: number) => a + rand() * (b - a);
  const samples: Sample[] = [];

  for (let k = 0; k < count; k++) {
    const r = rand();
    const habit = r < 0.55 ? between(0.02, 0.12) : r < 0.85 ? between(0.25, 0.5) : between(0.6, 0.9);
    const months = 2 + Math.floor(rand() * 10);
    const wonAt = rand() < 0.5 ? Math.floor(rand() * months) : -1;
    const history: HistoryItem[] = [];

    for (let i = 0; i < months; i++) {
      const p = Math.min(0.95, habit + (wonAt >= 0 && i > wonAt ? WON_BOOST : 0));
      const due = monthDue(i);
      if (rand() < p) {
        if (rand() < p * 0.35) {
          // did not finish paying (nothing, or only a part)
          const paid = rand() < 0.5 ? 0 : Math.round(between(0.2, 0.8) * AMOUNT);
          history.push({ required_amount: AMOUNT, amount_paid: paid, payment_date: paid ? addDays(due, 3) : null, due_date: due });
        } else {
          history.push({ required_amount: AMOUNT, amount_paid: AMOUNT, payment_date: addDays(due, 1 + Math.floor(rand() * p * 45)), due_date: due });
        }
      } else {
        history.push({ required_amount: AMOUNT, amount_paid: AMOUNT, payment_date: addDays(due, -Math.floor(rand() * 6)), due_date: due });
      }
    }

    const hasWon = wonAt >= 0;
    const today = addDays(monthDue(months), -1); // the day before the NEXT month's due date
    const pNext = Math.min(0.95, habit + (hasWon ? WON_BOOST : 0));
    samples.push({ x: computeFeatures(history, today, hasWon).vector, y: rand() < pNext ? 1 : 0 });
  }
  return samples;
}
