import { describe, expect, it } from "vitest";
import { computeFeatures } from "../src/lib/ml/features";
import { kmeans } from "../src/lib/ml/kmeans";
import { predictProba, sigmoid, trainLogistic } from "../src/lib/ml/logistic";
import { clusterMembers, getRiskModel, predictMemberRisks } from "../src/lib/ml/risk";

const pay = (due: string, paid: number, date: string | null) => ({ required_amount: 10000, amount_paid: paid, payment_date: date, due_date: due });

describe("features", () => {
  it("counts late, partial and unpaid months and ignores months not yet due", () => {
    const f = computeFeatures(
      [
        pay("2026-11-10", 10000, "2026-11-08"), // on time
        pay("2026-12-10", 5000, "2026-12-12"), // partial (still unpaid part)
        pay("2027-01-10", 0, null), // not due yet → ignored
      ],
      "2026-12-20",
      false,
    );
    expect(f.monthsOfHistory).toBe(2);
    expect(f.lateMonths).toBe(1);
    expect(f.vector[0]).toBe(0.5); // lateRate
    expect(f.vector[2]).toBe(0.5); // partialRate
    expect(f.vector[3]).toBe(0); // hasWon
  });
});

describe("logistic regression", () => {
  it("sigmoid is 0.5 at zero and between 0 and 1", () => {
    expect(sigmoid(0)).toBe(0.5);
    expect(sigmoid(50)).toBeLessThanOrEqual(1);
    expect(sigmoid(-50)).toBeGreaterThanOrEqual(0);
  });

  it("learns a simple rule (x > 0.5 → 1)", () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ x: [i / 100], y: (i > 50 ? 1 : 0) as 0 | 1 }));
    const m = trainLogistic(data);
    expect(predictProba(m, [0.9])).toBeGreaterThan(0.8);
    expect(predictProba(m, [0.1])).toBeLessThan(0.2);
  });

  it("the trained risk model beats the 'always guess the same' baseline", () => {
    const { metrics, model } = getRiskModel();
    expect(metrics.accuracy).toBeGreaterThan(metrics.baselineAccuracy);
    expect(model.weights[0]).toBeGreaterThan(0); // more late payments → more risk
  });
});

describe("member risk + clustering", () => {
  const members = [
    { id: "a", slot_code: "A", full_name: null, has_won: false, is_active: true },
    { id: "b", slot_code: "B", full_name: null, has_won: true, is_active: true },
    { id: "c", slot_code: "C", full_name: null, has_won: false, is_active: false },
  ];
  const payments = [
    { member_id: "a", ...pay("2026-10-10", 10000, "2026-10-05") },
    { member_id: "a", ...pay("2026-11-10", 10000, "2026-11-09") },
    { member_id: "b", ...pay("2026-10-10", 10000, "2026-10-30") },
    { member_id: "b", ...pay("2026-11-10", 3000, "2026-11-20") },
  ];

  it("gives the late member a higher risk and skips inactive members", () => {
    const r = predictMemberRisks(members, payments, "2026-12-01");
    expect(r).toHaveLength(2);
    expect(r[0].slot).toBe("B");
    expect(r[0].probability).toBeGreaterThan(r[1].probability);
  });

  it("puts clearly different members in different groups", () => {
    const groups = clusterMembers(predictMemberRisks(members, payments, "2026-12-01"));
    expect(groups.length).toBe(2);
    expect(groups[0].slots).toEqual(["A"]);
  });

  it("k-means separates two obvious groups", () => {
    const { assignments } = kmeans([[0, 0], [0.1, 0], [5, 5], [5.1, 5]], 2);
    expect(assignments[0]).toBe(assignments[1]);
    expect(assignments[2]).toBe(assignments[3]);
    expect(assignments[0]).not.toBe(assignments[2]);
  });
});
