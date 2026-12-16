"use client";
import { useState, useTransition } from "react";
import { BrainCircuit } from "lucide-react";
import { toast } from "sonner";
import { setAiEnabled } from "../ai/actions";

/** Settings card: one switch that shows or hides the AI & ML section everywhere in the admin panel. */
export function AiToggle({ enabled, isOwner }: { enabled: boolean; isOwner: boolean }) {
  const [on, setOn] = useState(enabled);
  const [pending, start] = useTransition();

  function change(next: boolean) {
    start(async () => {
      const r = await setAiEnabled(next);
      if (r.ok) {
        setOn(next);
        toast.success(r.message ?? "Saved");
      } else toast.error(r.error);
    });
  }

  return (
    <section className="card card-pad mt-5">
      <div className="flex items-start gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
          <BrainCircuit className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">AI features (payment-risk prediction + chatbot)</p>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Turn off to hide the “AI Insights” page, the dashboard risk card and the chatbot. No data is deleted; you can turn it on again any time.
          </p>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="size-5 accent-brand-600" checked={on} disabled={!isOwner || pending} onChange={(e) => change(e.target.checked)} />
          {on ? "On" : "Off"}
        </label>
      </div>
      {!isOwner && <p className="mt-2 text-xs text-slate-500">Only an owner can change this.</p>}
    </section>
  );
}
