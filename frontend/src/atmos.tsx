import React, { useEffect, useRef, useState } from "react";
import { PHOTOS, type PhotoKey } from "./content";
import { reduced, useScrollProgress, useTilt } from "./motion";

/** A real photograph: optional scroll parallax, pointer tilt and a curtain-style reveal. */
export function Photo({ k, className = "", parallax = 0, tilt = 0, reveal = true, pos = "center", eager = false, credit = true, children }: {
  k: PhotoKey; className?: string; parallax?: number; tilt?: number; reveal?: boolean; pos?: string; eager?: boolean; credit?: boolean; children?: React.ReactNode;
}) {
  const p = PHOTOS[k];
  const prog = useScrollProgress<HTMLElement>();
  const tl = useTilt<HTMLDivElement>(tilt);
  const [inView, setIn] = useState(!reveal);
  useEffect(() => {
    if (!reveal) return; const el = prog.current; if (!el) return;
    if (reduced()) { setIn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setIn(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <figure ref={prog as any} className={`ph ${inView ? "in" : ""} ${tilt ? "tilts" : ""} ${className}`} style={{ "--par": parallax } as React.CSSProperties}>
      <div className="ph-t" ref={tilt ? tl : undefined}>
        <img src={p.f} alt={p.alt} loading={eager ? "eager" : "lazy"} decoding="async" style={{ objectPosition: pos }} />
      </div>
      {children}
      {credit && <figcaption className="credit"><a href={`https://unsplash.com/photos/${p.id}`} target="_blank" rel="noreferrer">Photo · {p.by} / Unsplash</a></figcaption>}
    </figure>
  );
}

/** Rain streaks on a canvas, sized to its parent. Pauses off-screen and under reduced motion. */
export function Rain({ density = 0.12, className = "" }: { density?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext("2d")!; if (reduced()) return;
    let raf = 0, on = true, w = 0, h = 0; let drops: { x: number; y: number; l: number; v: number; a: number }[] = [];
    const size = () => { const r = cv.parentElement!.getBoundingClientRect(); const d = Math.min(devicePixelRatio, 1.5); w = cv.width = r.width * d; h = cv.height = r.height * d; const n = Math.round((r.width * r.height) / 10000 * density * 10); drops = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, l: 10 + Math.random() * 26, v: 7 + Math.random() * 9, a: 0.08 + Math.random() * 0.22 })); };
    const ro = new ResizeObserver(size); ro.observe(cv.parentElement!);
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) loop(); }); io.observe(cv);
    const loop = () => {
      cancelAnimationFrame(raf); if (!on) return;
      ctx.clearRect(0, 0, w, h); ctx.lineCap = "round";
      for (const d of drops) { ctx.strokeStyle = `rgba(246,222,186,${d.a})`; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * 0.12, d.y + d.l); ctx.stroke(); d.y += d.v; d.x -= d.v * 0.12; if (d.y > h) { d.y = -d.l; d.x = Math.random() * w * 1.1; } }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [density]);
  return <canvas ref={ref} className={`rain ${className}`} aria-hidden />;
}

/** Droplets clinging to glass: a still layer of small lit beads that slowly slide. */
export function Glass() {
  const beads = useRef(Array.from({ length: 26 }, (_, i) => ({ x: Math.random() * 100, y: Math.random() * 100, s: 6 + Math.random() * 10, d: 6 + Math.random() * 18, delay: -Math.random() * 20, i }))).current;
  return (
    <div className="glass" aria-hidden>
      {beads.map((b) => <i key={b.i} style={{ left: `${b.x}%`, top: `${b.y}%`, width: b.s, height: b.s * 1.15, animationDuration: `${b.d}s`, animationDelay: `${b.delay}s` }} />)}
    </div>
  );
}

const LEAF = "M12 1c2 3 2 5 1 7 2-1 4-1 6 1-2 1-3 3-3 5 2 0 3 1 4 3-3 0-5 0-6 2l-1 4h-2l-1-4c-1-2-3-2-6-2 1-2 2-3 4-3 0-2-1-4-3-5 2-2 4-2 6-1-1-2-1-4 1-7z";
/** A few maple leaves that drift down through a section. */
export function Leaves({ n = 6 }: { n?: number }) {
  const leaves = useRef(Array.from({ length: n }, (_, i) => ({ x: 6 + Math.random() * 88, s: 26 + Math.random() * 26, d: 14 + Math.random() * 12, delay: -Math.random() * 20, c: ["#b5552a", "#8a3a22", "#c98a3a", "#6e1f24"][i % 4], r: Math.random() * 360, sway: 30 + Math.random() * 60 }))).current;
  return (
    <div className="leaves" aria-hidden>
      {leaves.map((l, i) => (
        <svg key={i} viewBox="0 0 24 24" style={{ left: `${l.x}%`, width: l.s, animationDuration: `${l.d}s`, animationDelay: `${l.delay}s`, "--r": `${l.r}deg`, "--sway": `${l.sway}px` } as React.CSSProperties}>
          <path d={LEAF} fill={l.c} />
        </svg>
      ))}
    </div>
  );
}

/** Opening scene: the rainy street, the name, a pizza set down on the table, then the doors open. */
export function Intro({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState(0);
  const done = useRef(false);
  const finish = () => { if (done.current) return; done.current = true; setStage(3); setTimeout(onDone, 1100); };
  useEffect(() => {
    if (reduced()) { onDone(); return; }
    const ids = [setTimeout(() => setStage(1), 250), setTimeout(() => setStage(2), 1700), setTimeout(finish, 3700)];
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finish(); };
    addEventListener("keydown", k);
    return () => { ids.forEach(clearTimeout); removeEventListener("keydown", k); };
  }, []);
  const scene = (
    <div className="in-scene">
      <img className="in-bg" src={PHOTOS.A.f} alt="" />
      <div className="in-shade" />
      <div className="in-word" aria-hidden>{"TENZA".split("").map((c, i) => <span key={i} style={{ transitionDelay: `${i * 90}ms` }}>{c}</span>)}</div>
      <p className="in-sub">Wood-fired pizza on a rainy street</p>
      <div className="in-print"><img src={PHOTOS.G.f} alt="" /></div>
    </div>
  );
  return (
    <div className={`intro s${stage}`} role="dialog" aria-label="TENZA opening" onClick={finish}>
      <div className="in-half top">{scene}</div>
      <div className="in-half bot">{scene}</div>
      <Rain density={0.18} className="in-rain" />
      <button className="in-skip" onClick={(e) => { e.stopPropagation(); finish(); }}>Skip intro</button>
    </div>
  );
}
