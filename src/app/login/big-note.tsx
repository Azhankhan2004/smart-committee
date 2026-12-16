/** A large decorative PKR note used as a soft background (pure CSS, no images). */
export function BigNote({
  value,
  from,
  to,
  ink,
  className,
  style,
}: {
  value: string;
  from: string;
  to: string;
  ink: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute h-[230px] w-[480px] overflow-hidden rounded-[18px] shadow-2xl ${className ?? ""}`}
      style={{ background: `linear-gradient(125deg, ${from}, ${to})`, ...style }}
    >
      {/* fine wave lines */}
      <div
        className="absolute inset-0 opacity-30"
        style={{ backgroundImage: "repeating-radial-gradient(circle at 25% 50%, transparent 0 9px, rgba(255,255,255,0.35) 9px 10px)" }}
      />
      <div className="absolute inset-[12px] rounded-[12px] border-2 border-white/45" />
      <div className="absolute inset-[22px] rounded-[8px] border border-black/15" />
      {/* watermark */}
      <div className="absolute left-[60px] top-1/2 grid size-[120px] -translate-y-1/2 place-items-center rounded-full bg-white/25 ring-2 ring-white/50">
        <span className="text-3xl font-black text-white/90">HFH</span>
      </div>
      <p className="absolute right-[36px] top-[28px] text-6xl font-black" style={{ color: ink }}>{value}</p>
      <p className="absolute right-[38px] top-[100px] text-sm font-bold tracking-[0.4em]" style={{ color: ink }}>RUPEES</p>
      <p className="absolute bottom-[30px] left-[200px] text-lg font-black tracking-widest" style={{ color: ink }}>PKR · HOPE FOR HELP</p>
      <div className="absolute bottom-[34px] right-[36px] h-[60px] w-[10px] rounded bg-gradient-to-b from-white/70 via-slate-300/60 to-white/70" />
    </div>
  );
}
