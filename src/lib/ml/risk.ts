// ------------------------------------------------------------------
// Payment-risk prediction for real committee members.
// Uses the logistic regression model (trained once, then cached) and
// K-Means to group members by payment behaviour.
// ------------------------------------------------------------------

import { computeFeatures, FEATURE_NAMES, type HistoryItem } from "./features";
import { kmeans } from "./kmeans";
import { contributions, evaluate, predictProba, trainLogistic, type LogisticModel, type Metrics } from "./logistic";
import { generateSyntheticData } from "./synthetic";

export type RiskLevel = "low" | "medium" | "high";

export type TrainedRiskModel = {
  model: LogisticModel;
  metrics: Metrics;
  trainedOn: number;
  featureNames: readonly string[];
};

let cached: TrainedRiskModel | null = null;

/** Trains on synthetic data (80% train / 20% test). Runs once per server start (~tens of ms). */
export function getRiskModel(): TrainedRiskModel {
  if (cached) return cached;
  const data = generateSyntheticData(600);
  const cut = Math.floor(data.length * 0.8);
  const train = data.slice(0, cut);
  const test = data.slice(cut);
  const model = trainLogistic(train);
  cached = { model, metrics: evaluate(model, test), trainedOn: train.length, featureNames: FEATURE_NAMES };
  return cached;
}

export function riskLevel(p: number): RiskLevel {
  if (p >= 0.6) return "high";
  if (p >= 0.3) return "medium";
  return "low";
}

const REASON_TEXT: Record<string, string> = {
  lateRate: "Often paid after the due date",
  avgDaysLate: "Payments came many days late",
  partialRate: "Paid only part of the amount before",
  hasWon: "Has already received the committee payout",
};

export type MemberRisk = {
  memberId: string;
  slot: string;
  name: string | null;
  probability: number;
  level: RiskLevel;
  reasons: string[];
  monthsOfHistory: number;
  lateMonths: number;
  avgDaysLate: number;
  lowData: boolean;
  /** Raw features, used for clustering. */
  vector: number[];
};

export type RiskInputMember = { id: string; slot_code: string; full_name: string | null; has_won: boolean; is_active: boolean };
export type RiskInputPayment = HistoryItem & { member_id: string };

export function predictMemberRisks(members: RiskInputMember[], payments: RiskInputPayment[], today: string): MemberRisk[] {
  const { model } = getRiskModel();
  return members
    .filter((m) => m.is_active)
    .map((m) => {
      const f = computeFeatures(payments.filter((p) => p.member_id === m.id), today, m.has_won);
      const probability = predictProba(model, f.vector);
      const contrib = contributions(model, f.vector);
      const reasons = contrib
        .map((c, j) => ({ c, name: FEATURE_NAMES[j] }))
        .filter((r) => r.c > 0.15 && f.vector[FEATURE_NAMES.indexOf(r.name)] > 0)
        .sort((a, b) => b.c - a.c)
        .slice(0, 2)
        .map((r) => REASON_TEXT[r.name]);
      return {
        memberId: m.id,
        slot: m.slot_code,
        name: m.full_name,
        probability,
        level: riskLevel(probability),
        reasons: reasons.length ? reasons : ["Good payment record so far"],
        monthsOfHistory: f.monthsOfHistory,
        lateMonths: f.lateMonths,
        avgDaysLate: f.avgDaysLate,
        lowData: f.monthsOfHistory < 2,
        vector: f.vector,
      };
    })
    .sort((a, b) => b.probability - a.probability || a.slot.localeCompare(b.slot));
}

export type Cluster = { name: string; slots: string[]; avgLateRate: number; avgDaysLate: number };

const CLUSTER_NAMES = ["On-time payers", "Sometimes late", "Often late"];

/** Groups members (with at least one finished month) by behaviour using K-Means (k = 3). */
export function clusterMembers(risks: MemberRisk[]): Cluster[] {
  const withData = risks.filter((r) => r.monthsOfHistory > 0);
  if (withData.length === 0) return [];
  // Behaviour features only: late rate, days late, partial rate
  const points = withData.map((r) => [r.vector[0], r.vector[1], r.vector[2]]);
  const { assignments, centroids } = kmeans(points, 3);

  const groups = centroids.map((c, i) => ({
    score: c[0] + c[1] + c[2],
    slots: withData.filter((_, k) => assignments[k] === i).map((r) => r.slot),
    avgLateRate: c[0],
    avgDaysLate: c[1] * 30,
  }));
  const ordered = groups.filter((g) => g.slots.length).sort((a, b) => a.score - b.score);

  return ordered.map((g, rank) => {
    // With 3 groups use the ranking; with fewer, name them by how late they actually are.
    let name: string;
    if (ordered.length === 3) name = CLUSTER_NAMES[rank];
    else name = g.avgLateRate < 0.15 ? CLUSTER_NAMES[0] : g.avgLateRate < 0.5 ? CLUSTER_NAMES[1] : CLUSTER_NAMES[2];
    return { name, slots: g.slots.sort(), avgLateRate: g.avgLateRate, avgDaysLate: Math.round(g.avgDaysLate * 10) / 10 };
  });
}
