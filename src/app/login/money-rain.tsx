"use client";
import { useEffect, useRef } from "react";

/**
 * Falling PKR notes on a <canvas>: notes tumble in 3D (flip), sway, drift and fall at
 * three depths (parallax). Notes are pre-drawn once to small off-screen canvases, so
 * each frame is just a few drawImage calls. Respects "reduce motion".
 */

type NoteKind = { value: string; from: string; to: string; ink: string };
const KINDS: NoteKind[] = [
  { value: "5000", from: "#e7b84a", to: "#a8741d", ink: "#5a3a06" },
  { value: "1000", from: "#5b8fd6", to: "#1f4f91", ink: "#0b2348" },
  { value: "500", from: "#4fbf86", to: "#13724a", ink: "#053b24" },
  { value: "100", from: "#e2685c", to: "#9e2b25", ink: "#4d0d0a" },
];

const W = 120;
const H = 58;

function drawNote(k: NoteKind, dpr: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W * dpr;
  c.height = H * dpr;
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  const r = 6;
  const path = new Path2D();
  path.roundRect(1, 1, W - 2, H - 2, r);
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, k.from);
  grad.addColorStop(1, k.to);
  g.fillStyle = grad;
  g.fill(path);
  // guilloche-like wave pattern
  g.save();
  g.clip(path);
  g.strokeStyle = "rgba(255,255,255,0.18)";
  g.lineWidth = 0.8;
  for (let i = -4; i < 10; i++) {
    g.beginPath();
    for (let x = 0; x <= W; x += 4) g.lineTo(x, i * 7 + Math.sin(x / 9 + i) * 3);
    g.stroke();
  }
  // watermark circle
  g.fillStyle = "rgba(255,255,255,0.22)";
  g.beginPath();
  g.arc(W * 0.27, H / 2, 15, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.45)";
  g.lineWidth = 1.2;
  g.stroke();
  g.restore();
  // borders
  g.strokeStyle = "rgba(255,255,255,0.55)";
  g.lineWidth = 1.4;
  g.stroke(path);
  g.strokeStyle = "rgba(0,0,0,0.18)";
  g.lineWidth = 1;
  g.strokeRect(6, 6, W - 12, H - 12);
  // text
  g.fillStyle = k.ink;
  g.font = "800 17px ui-sans-serif, system-ui, sans-serif";
  g.textAlign = "right";
  g.fillText(k.value, W - 10, 24);
  g.font = "700 9px ui-sans-serif, system-ui, sans-serif";
  g.fillText("RUPEES", W - 10, 36);
  g.textAlign = "left";
  g.font = "800 11px ui-sans-serif, system-ui, sans-serif";
  g.fillText("PKR", 10, H - 10);
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.font = "900 11px ui-sans-serif, system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText("HFH", W * 0.27, H / 2 + 4);
  return c;
}

type Particle = {
  x: number; y: number; z: number; // z: 0.35 (far) .. 1 (near)
  vy: number; vx: number;
  rot: number; vr: number;
  flip: number; vf: number;
  sway: number; swaySpeed: number;
  img: number;
};

export function MoneyRain({ density = 1, className }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sprites = KINDS.map((k) => drawNote(k, dpr));
    let w = 0, h = 0;
    let parts: Particle[] = [];
    let raf = 0;
    let last = performance.now();

    const spawn = (anywhere: boolean): Particle => {
      const z = 0.35 + Math.random() * 0.65;
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -80 - Math.random() * 200,
        z,
        vy: (40 + Math.random() * 50) * z,
        vx: (Math.random() - 0.5) * 20,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 1.6,
        flip: Math.random() * Math.PI * 2,
        vf: 1.5 + Math.random() * 2.5,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.8 + Math.random() * 1.2,
        img: Math.floor(Math.random() * sprites.length),
      };
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      const count = Math.round(Math.min(46, (w * h) / 26000) * density);
      parts = Array.from({ length: Math.max(8, count) }, () => spawn(true)).sort((a, b) => a.z - b.z);
    };

    const draw = (dt: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.sway += p.swaySpeed * dt;
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(p.sway) * 30 * p.z) * dt;
        p.rot += p.vr * dt;
        p.flip += p.vf * dt;
        if (p.y > h + 80) Object.assign(p, spawn(false));
        const s = 0.55 * p.z + 0.15;
        const flipX = Math.cos(p.flip); // 3D tumble: note gets thin when edge-on
        ctx.save();
        ctx.globalAlpha = 0.35 + p.z * 0.6;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(s * (Math.abs(flipX) < 0.08 ? 0.08 * Math.sign(flipX || 1) : flipX), s);
        // darker when the back side faces us
        ctx.filter = flipX < 0 ? "brightness(0.75)" : "none";
        ctx.drawImage(sprites[p.img], -W / 2, -H / 2, W, H);
        ctx.restore();
      }
      ctx.filter = "none";
    };

    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (canvas.offsetParent !== null) draw(dt); // skip when hidden (e.g. mobile/desktop variant)
      raf = requestAnimationFrame(loop);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (reduce) draw(0);
    else raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [density]);

  return <canvas ref={ref} aria-hidden className={className} />;
}
