"use client";
import { useEffect, useState } from "react";

const TARGET = 170_000;
const NOTES = [
  { c1: "#e7b84a", c2: "#a8741d", v: "5000" },
  { c1: "#5b8fd6", c2: "#1f4f91", v: "1000" },
  { c1: "#4fbf86", c2: "#13724a", v: "500" },
  { c1: "#e7b84a", c2: "#a8741d", v: "5000" },
  { c1: "#5b8fd6", c2: "#1f4f91", v: "1000" },
  { c1: "#e2685c", c2: "#9e2b25", v: "100" },
  { c1: "#e7b84a", c2: "#a8741d", v: "5000" },
  { c1: "#4fbf86", c2: "#13724a", v: "500" },
];

/** A cash-counting machine that shoots notes out of its top while the display counts to PKR 170,000. */
export function MoneyMachine() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(TARGET);
      return;
    }
    let v = 0;
    let hold = 0;
    const id = setInterval(() => {
      if (v >= TARGET) {
        if (++hold > 25) {
          v = 0;
          hold = 0;
        }
      } else v = Math.min(TARGET, v + 1000 * (1 + Math.floor(Math.random() * 5)));
      setCount(v);
    }, 80);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="mm-wrap relative h-[300px] w-[260px] select-none" aria-hidden>
      {/* notes flying out */}
      <div className="absolute left-[38px] top-[78px] h-0 w-[180px]">
        {NOTES.map((n, i) => (
          <div
            key={i}
            className="mm-note absolute left-[20px] top-0 h-[34px] w-[140px] rounded-[4px] shadow-lg"
            style={{ background: `linear-gradient(120deg, ${n.c1}, ${n.c2})`, animationDelay: `${i * 0.32}s` }}
          >
            <span className="absolute inset-[3px] rounded-[3px] border border-white/40" />
            <span className="absolute left-2 top-1/2 size-5 -translate-y-1/2 rounded-full bg-white/30 ring-1 ring-white/50" />
            <span className="absolute right-2 top-1 text-[11px] font-black text-black/60">{n.v}</span>
            <span className="absolute bottom-0.5 right-2 text-[7px] font-bold tracking-widest text-black/50">PKR</span>
          </div>
        ))}
      </div>

      {/* machine body */}
      <div className="mm-body absolute bottom-6 left-0 h-[200px] w-[260px]">
        {/* top slot */}
        <div className="absolute left-[30px] top-[-10px] h-[22px] w-[200px] rounded-t-xl bg-gradient-to-b from-slate-500 to-slate-800 shadow-[inset_0_2px_0_rgba(255,255,255,0.25)]" />
        <div className="absolute left-[44px] top-[-4px] h-[6px] w-[172px] rounded-full bg-black/80 shadow-[0_0_12px_rgba(16,185,129,0.6)]" />
        {/* main */}
        <div className="absolute inset-x-0 top-[12px] bottom-0 overflow-hidden rounded-[22px] bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950 shadow-2xl ring-1 ring-white/10">
          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/10 to-transparent" />
          <div className="mm-shine absolute -left-1/2 top-0 h-full w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          {/* display */}
          <div className="absolute left-[18px] right-[18px] top-[18px] rounded-xl bg-black/80 px-3 py-2 ring-1 ring-emerald-400/30 shadow-[inset_0_0_18px_rgba(16,185,129,0.25)]">
            <p className="text-[9px] font-semibold uppercase tracking-[0.25em] text-emerald-400/70">Counting · PKR</p>
            <p className="font-mono text-[26px] font-black leading-tight tabular-nums text-emerald-300 [text-shadow:0_0_12px_rgba(52,211,153,0.8)]">
              {count.toLocaleString("en-PK")}
            </p>
          </div>
          {/* buttons + LEDs */}
          <div className="absolute bottom-[54px] left-[18px] flex gap-2">
            {["bg-emerald-400", "bg-amber-400", "bg-rose-400"].map((c, i) => (
              <span key={c} className={`mm-led size-2.5 rounded-full ${c}`} style={{ animationDelay: `${i * 0.4}s` }} />
            ))}
          </div>
          <div className="absolute bottom-[50px] right-[18px] flex gap-1.5">
            {["ADD", "BATCH", "START"].map((b) => (
              <span key={b} className="rounded-md bg-slate-600 px-1.5 py-1 text-[7px] font-bold tracking-wider text-slate-200 shadow-[inset_0_-2px_0_rgba(0,0,0,0.35)]">{b}</span>
            ))}
          </div>
          {/* tray with growing stack */}
          <div className="absolute inset-x-[22px] bottom-[12px] h-[30px] rounded-lg bg-black/50 ring-1 ring-white/10">
            <div className="mm-stack absolute bottom-[3px] left-1/2 h-[22px] w-[120px] -translate-x-1/2 origin-bottom rounded-sm bg-[repeating-linear-gradient(180deg,#a8741d_0_2px,#e7b84a_2px_4px)] shadow-md" />
          </div>
          <p className="absolute bottom-[-1px] right-3 text-[8px] font-bold tracking-[0.3em] text-white/25">HFH · CASH</p>
        </div>
      </div>
      {/* glow under machine */}
      <div className="absolute bottom-2 left-6 h-6 w-[220px] rounded-full bg-emerald-400/30 blur-xl" />
    </div>
  );
}
