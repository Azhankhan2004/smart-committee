import Link from "next/link";
import { Bot, BrainCircuit, FlaskConical, Users } from "lucide-react";
import { Badge, Card, EmptyState, Notice, PageHeader, StatCard } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { loadAiData } from "@/lib/ai/load";
import { geminiConfigured, getAiEnabled } from "@/lib/ai/settings";
import { FEATURE_LABELS, FEATURE_NAMES } from "@/lib/ml/features";
import { getRiskModel, type RiskLevel } from "@/lib/ml/risk";
import { formatDate } from "@/lib/dates";
import { ChatClient } from "./chat-client";

export const metadata = { title: "AI Insights" };

/** The "How the model works" card. Hidden for now; change to true to show it again. */
const SHOW_MODEL_DETAILS = false;

const levelTone: Record<RiskLevel, "green" | "amber" | "red"> = { low: "green", medium: "amber", high: "red" };
const levelLabel: Record<RiskLevel, string> = { low: "Low", medium: "Medium", high: "High" };
const pct = (n: number) => `${Math.round(n * 100)}%`;

export default async function AiPage() {
  const { db, committeeId, role } = await requireAdmin();
  if (!(await getAiEnabled(db, committeeId))) {
    return (
      <>
        <PageHeader title="AI Insights" />
        <Notice tone="blue" title="AI features are switched off">
          {role === "owner" ? <>Turn them on in <Link href="/settings" className="font-semibold underline">Settings → AI features</Link>.</> : "Ask the committee owner to turn them on in Settings."}
        </Notice>
      </>
    );
  }

  const data = await loadAiData(db, committeeId);
  if (!data) return <EmptyState title="Settings missing">This committee has no settings row.</EmptyState>;
  const { risks, clusters, today } = data;
  const { metrics, trainedOn, model } = getRiskModel();
  const high = risks.filter((r) => r.level === "high").length;
  const medium = risks.filter((r) => r.level === "medium").length;
  const lowData = risks.length > 0 && risks.every((r) => r.lowData);

  return (
    <>
      <PageHeader
        title="AI Insights"
        description={`Machine-learning payment-risk prediction, member groups and the Committee Assistant chatbot · ${formatDate(today)}`}
      />

      {lowData && (
        <div className="mb-5">
          <Notice tone="amber" title="Abhi data kam hai">
            Members ki payment history abhi sirf kuch mahinon ki hai, is liye predictions kam pakki hain. Har mahine payments record hone ke saath predictions behtar hoti jayengi.
          </Notice>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="High risk" value={high} hint="May pay late next time" icon={<BrainCircuit className="size-5" />} accent="red" />
        <StatCard label="Medium risk" value={medium} hint="Keep an eye on them" icon={<BrainCircuit className="size-5" />} accent="gold" />
        <StatCard label="Model accuracy" value={pct(metrics.accuracy)} hint={`Baseline (always guess) ${pct(metrics.baselineAccuracy)}`} icon={<FlaskConical className="size-5" />} />
        <StatCard label="Member groups" value={clusters.length} hint="Found by K-Means clustering" icon={<Users className="size-5" />} accent="slate" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Payment-risk prediction (next payment)" action={<span className="text-xs text-slate-500">Logistic Regression</span>}>
          {risks.length === 0 ? (
            <EmptyState title="No active members" />
          ) : (
            <div className="table-wrap -mx-4 sm:-mx-5">
              <table className="table">
                <thead>
                  <tr>
                    <th>Slot</th>
                    <th>Risk</th>
                    <th className="text-right">Chance late</th>
                    <th className="hidden sm:table-cell">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {risks.map((r) => (
                    <tr key={r.memberId}>
                      <td className="font-medium">
                        Slot {r.slot}
                        <span className="block text-[11px] font-normal text-slate-500">
                          {r.monthsOfHistory} month{r.monthsOfHistory === 1 ? "" : "s"} of history{r.lowData ? " · low data" : ""}
                        </span>
                      </td>
                      <td><Badge tone={levelTone[r.level]}>{levelLabel[r.level]}</Badge></td>
                      <td className="text-right tabular-nums">{pct(r.probability)}</td>
                      <td className="hidden text-xs text-slate-500 sm:table-cell">{r.reasons.join(" · ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-slate-500">
            Ye sirf andaza (prediction) hai, pakki baat nahi. Iska istemal reminder jaldi bhejne ke liye karein, kisi member ko sharminda karne ke liye nahi.
          </p>
        </Card>

        <Card className="lg:col-span-2" title="Member groups" action={<span className="text-xs text-slate-500">K-Means (k = 3)</span>}>
          {clusters.length === 0 ? (
            <EmptyState title="Not enough history yet">Groups appear after at least one month’s due date has passed.</EmptyState>
          ) : (
            <div className="space-y-3">
              {clusters.map((c) => (
                <div key={c.name + c.slots.join()} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{c.name}</p>
                    <Badge>{c.slots.length} member{c.slots.length === 1 ? "" : "s"}</Badge>
                  </div>
                  <p className="mt-1 text-sm">{c.slots.map((s) => `Slot ${s}`).join(", ")}</p>
                  <p className="mt-1 text-xs text-slate-500">Late in {pct(c.avgLateRate)} of months · {c.avgDaysLate} days late on average</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-5" title={<span className="flex items-center gap-2"><Bot className="size-4" /> Committee Assistant (AI chatbot)</span>}>
        <ChatClient geminiReady={geminiConfigured()} />
      </Card>

      {/* Model details are kept in the code but hidden on screen. Set SHOW_MODEL_DETAILS = true to show them again. */}
      {SHOW_MODEL_DETAILS && (
        <>
      <Card className="mt-5" title="How the model works">
        <div className="grid gap-5 text-sm md:grid-cols-2">
          <div className="space-y-2">
            <p>
              <span className="font-semibold">Algorithm:</span> Logistic Regression, written from scratch in TypeScript and trained with gradient descent.
            </p>
            <p>
              <span className="font-semibold">Training data:</span> {trainedOn} simulated committee members (synthetic data), because the real committee does not have enough history yet. Tested on {metrics.tested} examples the model never saw.
            </p>
            <p>
              <span className="font-semibold">Results:</span> accuracy {pct(metrics.accuracy)}, precision {pct(metrics.precision)}, recall {pct(metrics.recall)}. A model that always guesses “on time” would get {pct(metrics.baselineAccuracy)}.
            </p>
          </div>
          <div>
            <p className="mb-2 font-semibold">Learned weights (bigger = pushes risk up more)</p>
            <ul className="space-y-1.5">
              {FEATURE_NAMES.map((f, i) => (
                <li key={f} className="flex items-center gap-2">
                  <span className="w-48 shrink-0 text-slate-600 dark:text-slate-300">{FEATURE_LABELS[f]}</span>
                  <span className="h-2 rounded-full bg-brand-500" style={{ width: `${Math.min(100, Math.abs(model.weights[i]) * 80)}px` }} />
                  <span className="tabular-nums text-xs text-slate-500">{model.weights[i].toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Card>
        </>
      )}
    </>
  );
}
