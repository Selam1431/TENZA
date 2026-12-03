import React, { useEffect, useRef, useState } from "react";

export const reduced = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = () => typeof matchMedia !== "undefined" && matchMedia("(pointer: fine)").matches;

/** Global pointer, smoothed. Writes --mx/--my (0..1) on :root for spotlight + parallax. */
export function usePointerVars() {
  useEffect(() => {
    if (reduced()) return;
    let tx = 0.5, ty = 0.5, x = 0.5, y = 0.5, raf = 0;
    const mv = (e: PointerEvent) => { tx = e.clientX / innerWidth; ty = e.clientY / innerHeight; };
    const tick = () => { x += (tx - x) * 0.08; y += (ty - y) * 0.08; const s = document.documentElement.style; s.setProperty("--mx", x.toFixed(4)); s.setProperty("--my", y.toFixed(4)); raf = requestAnimationFrame(tick); };
    addEventListener("pointermove", mv); raf = requestAnimationFrame(tick);
    return () => { removeEventListener("pointermove", mv); cancelAnimationFrame(raf); };
  }, []);
}

/** Ring + dot cursor follower. The native cursor stays visible for accessibility. */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null), dot = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!fine() || reduced()) return;
    setOn(true);
    let x = -100, y = -100, rx = -100, ry = -100, raf = 0;
    const mv = (e: PointerEvent) => {
      x = e.clientX; y = e.clientY;
      const t = e.target as Element;
      const hot = t.closest?.("a,button,[role=button],input,select,label,textarea");
      ring.current?.classList.toggle("hot", !!hot);
      const lab = t.closest?.("[data-cursor]")?.getAttribute("data-cursor") || "";
      if (ring.current) ring.current.dataset.label = lab;
      ring.current?.classList.toggle("lab", !!lab);
    };
    const tick = () => { rx += (x - rx) * 0.18; ry += (y - ry) * 0.18; if (ring.current) ring.current.style.transform = `translate(${rx}px,${ry}px)`; if (dot.current) dot.current.style.transform = `translate(${x}px,${y}px)`; raf = requestAnimationFrame(tick); };
    addEventListener("pointermove", mv); raf = requestAnimationFrame(tick);
    return () => { removeEventListener("pointermove", mv); cancelAnimationFrame(raf); };
  }, []);
  if (!on) return null;
  return (<><div className="cur-ring" ref={ring} aria-hidden /><div className="cur-dot" ref={dot} aria-hidden /></>);
}

/** Magnetic pull toward the pointer while hovered. */
export function useMagnetic<T extends HTMLElement>(strength = 0.35) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el || !fine() || reduced()) return;
    const mv = (e: PointerEvent) => { const r = el.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); el.style.transform = `translate(${dx * strength}px,${dy * strength}px)`; };
    const out = () => { el.style.transform = ""; };
    el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", out);
    return () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", out); };
  }, [strength]);
  return ref;
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "solid" | "ghost" | "light"; strength?: number };
export function Mag({ variant = "solid", strength, className = "", children, ...p }: BtnProps) {
  const ref = useMagnetic<HTMLButtonElement>(strength);
  return (<button ref={ref} className={`mag ${variant} ${className}`} {...p}><span className="mag-in">{children}</span></button>);
}

/** Adds .in when scrolled into view. */
export function Reveal({ as = "div", className = "", children, delay = 0, ...rest }: { as?: any; className?: string; children: React.ReactNode; delay?: number } & Record<string, any>) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (reduced()) { el.classList.add("in"); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("in"); io.disconnect(); } }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    io.observe(el); return () => io.disconnect();
  }, []);
  const Tag = as;
  return <Tag ref={ref} className={`rv ${className}`} style={{ "--d": `${delay}ms` } as React.CSSProperties} {...rest}>{children}</Tag>;
}

/** Headline that reveals word by word, each word rising out of a mask. */
export function Words({ text, as = "h2", className = "", delay = 0 }: { text: string; as?: any; className?: string; delay?: number }) {
  return (
    <Reveal as={as} className={`words ${className}`} delay={delay} aria-label={text}>
      {text.split(" ").map((w, i) => (<span className="w" key={i} aria-hidden><span style={{ transitionDelay: `${delay + i * 70}ms` }}>{w}</span></span>))}
    </Reveal>
  );
}

/** 3D tilt from pointer position over the element (or the window). */
export function useTilt<T extends HTMLElement>(max = 12, global = false) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el || reduced() || !fine()) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const target: any = global ? window : el;
    const mv = (e: PointerEvent) => { const r = global ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : el.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; };
    const out = () => { tx = 0; ty = 0; };
    const tick = () => { x += (tx - x) * 0.07; y += (ty - y) * 0.07; el.style.setProperty("--rx", `${(-y * max).toFixed(2)}deg`); el.style.setProperty("--ry", `${(x * max).toFixed(2)}deg`); el.style.setProperty("--tx", x.toFixed(3)); el.style.setProperty("--ty", y.toFixed(3)); raf = requestAnimationFrame(tick); };
    target.addEventListener("pointermove", mv); if (!global) el.addEventListener("pointerleave", out);
    raf = requestAnimationFrame(tick);
    return () => { target.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", out); cancelAnimationFrame(raf); };
  }, [max, global]);
  return ref;
}

/** Scroll progress of an element through the viewport, 0..1, written as --p. */
export function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (reduced()) { el.style.setProperty("--p", "1"); return; }
    let raf = 0;
    const f = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const r = el.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height * 0.4))); el.style.setProperty("--p", p.toFixed(3)); }); };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f);
    return () => { removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, []);
  return ref;
}

/* ---------- Ethiopian pattern language ---------- */

/** One tilf unit: diamond, inner cross, flanking triangles. Drawn as stitches. */
function TilfUnit({ x, palette }: { x: number; palette: string[] }) {
  const [a, b, c] = palette;
  return (
    <g transform={`translate(${x} 0)`}>
      <path pathLength={1} d="M24 4 L40 20 L24 36 L8 20Z" stroke={a} />
      <path pathLength={1} d="M24 11 V29 M15 20 H33" stroke={b} />
      <path pathLength={1} d="M24 14 L30 20 L24 26 L18 20Z" stroke={c} />
      <path pathLength={1} d="M0 4 L6 10 L0 16 M48 24 L42 30 L48 36" stroke={b} />
      <path pathLength={1} d="M0 40 L12 40 M36 40 L48 40 M0 0 H12 M36 0 H48" stroke={c} />
    </g>
  );
}

export function StitchBand({ palette = ["#c9a24a", "#b3261e", "#6f7a45"], className = "", units = 40 }: { palette?: string[]; className?: string; units?: number }) {
  const ref = useScrollProgress<HTMLDivElement>();
  return (
    <div className={`stitch ${className}`} ref={ref} aria-hidden>
      <svg viewBox={`0 0 ${units * 48} 40`} preserveAspectRatio="xMinYMid slice">
        {Array.from({ length: units }, (_, i) => <TilfUnit key={i} x={i * 48} palette={i % 2 ? [palette[0], palette[2], palette[1]] : palette} />)}
      </svg>
    </div>
  );
}

/** A mesob — the coiled, woven Ethiopian basket — seen from above. */
export function Mesob({ className = "" }: { className?: string }) {
  const rings = Array.from({ length: 26 }, (_, i) => 30 + i * 9);
  const deco: Record<number, [string, string]> = { 6: ["#b3261e", "14 10"], 7: ["#b3261e", "6 18"], 12: ["#6f7a45", "22 8"], 13: ["#c9a24a", "4 6"], 18: ["#b3261e", "30 12"], 19: ["#d9622b", "8 34"], 23: ["#6f7a45", "10 10"] };
  return (
    <svg className={`mesob ${className}`} viewBox="0 0 520 520" aria-hidden>
      {rings.map((r, i) => (
        <g key={r}>
          <circle cx="260" cy="260" r={r} fill="none" stroke="#9c7a45" strokeOpacity=".55" strokeWidth="7.5" strokeDasharray="2.2 2.6" />
          {deco[i] && <circle cx="260" cy="260" r={r} fill="none" stroke={deco[i][0]} strokeWidth="7.5" strokeDasharray={deco[i][1]} opacity=".85" />}
        </g>
      ))}
    </svg>
  );
}

export function Diamond({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 1 L23 12 L12 23 L1 12Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 6 V18 M6 12 H18" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 9 L15 12 L12 15 L9 12Z" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (<span className={`wm ${className}`} aria-label="TENZA"><Diamond className="wm-d" size={16} /><span aria-hidden>TENZA</span></span>);
}

/** Animated count-up for numbers. */
export function Count({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const [v, setV] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced()) { setV(value); return; }
    const a = from.current, b = value, t0 = performance.now(); let raf = 0;
    const step = (t: number) => { const k = Math.min(1, (t - t0) / 600); const e = 1 - (1 - k) ** 3; setV(a + (b - a) * e); if (k < 1) raf = requestAnimationFrame(step); else from.current = b; };
    raf = requestAnimationFrame(step); return () => { cancelAnimationFrame(raf); from.current = b; };
  }, [value]);
  return <>{v.toFixed(decimals)}{suffix}</>;
}
