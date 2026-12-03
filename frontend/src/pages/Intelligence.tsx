import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Photo } from "../atmos";
import { Count, Mag } from "../motion";
import { useStore } from "../store";
import { api } from "../api/client";
import { asApiError, useApi } from "../api/hooks";
import type { ChatResponse, ChatTurn, Goal, Nutrients, NutritionReport, PizzaConfig, Recommendation, SizeId } from "../api/types";
import { describePizza, money, pizzaName, signatureConfig, toppingsFor, useMenu } from "../menu";
import { DietTags, Loading, Problem, usePizzaNutrition } from "../shared";
import { NutrientTable } from "./Builder";

// FDA Daily Values (2,000 kcal reference diet), used only to scale the rings.
const DV = { protein_g: 50, carbs_g: 275, fat_g: 78, fiber_g: 28 };
const RINGS: { k: keyof typeof DV; label: string; c: string }[] = [
  { k: "protein_g", label: "Protein", c: "var(--burgundy-l)" }, { k: "carbs_g", label: "Carbohydrates", c: "var(--amber)" },
  { k: "fat_g", label: "Fat", c: "var(--orange)" }, { k: "fiber_g", label: "Fiber", c: "var(--olive)" },
];

function Rings({ m, unit }: { m: Nutrients; unit: string }) {
  return (
    <div className="rings">
      <div className="rings-fig">
        <svg viewBox="0 0 240 240" aria-hidden>
          {RINGS.map((r, i) => { const R = 108 - i * 20, C = 2 * Math.PI * R, f = Math.min(1, m[r.k] / DV[r.k]); return (
            <g key={r.k}><circle cx="120" cy="120" r={R} className="ring-bg" /><circle cx="120" cy="120" r={R} className="ring-fg" stroke={r.c} strokeDasharray={C} strokeDashoffset={C * (1 - f)} transform="rotate(-90 120 120)" /></g>); })}
        </svg>
        <div className="rings-c"><b><Count value={m.kcal} /></b><span>kcal {unit}</span></div>
      </div>
      <dl className="rings-l">{RINGS.map((r) => <div key={r.k}><dt><i style={{ background: r.c }} />{r.label}</dt><dd><Count value={m[r.k]} decimals={1} /> g <small>{Math.round((m[r.k] / DV[r.k]) * 100)}% DV</small></dd></div>)}</dl>
    </div>
  );
}

function Sources({ r, whole }: { r: NutritionReport; whole: boolean }) {
  const k = whole ? 1 : 1 / r.slices;
  const rows = r.ingredients.map((i) => [i.name, i.nutrients.kcal * k] as [string, number]).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] || 1, tot = rows.reduce((s, x) => s + x[1], 0) || 1;
  return (
    <div className="srcs"><h3 className="h4">Where the calories come from</h3>
      {rows.map(([n, v]) => <div className="src" key={n}><span>{n}</span><div className="bar"><i style={{ width: `${(v / max) * 100}%` }} /></div><em>{Math.round((v / tot) * 100)}%</em></div>)}
      <details className="fdc">
        <summary>USDA foods behind these numbers</summary>
        <ul>{r.ingredients.map((i) => <li key={i.name}><b>{i.name}</b>, {Math.round(i.grams)} g: {i.sources.map((s) => <a key={s.fdcId} href={`https://fdc.nal.usda.gov/food-details/${s.fdcId}/nutrients`} target="_blank" rel="noreferrer">FDC {s.fdcId}</a>).reduce<React.ReactNode[]>((a, x, j) => (j ? [...a, ", ", x] : [x]), [])}{i.note ? ` · ${i.note}` : ""}</li>)}</ul>
      </details>
    </div>
  );
}

// ---------- Recommendations ----------

const GOALS: { id: Goal; label: string }[] = [
  { id: "HIGH_PROTEIN", label: "More protein" }, { id: "HIGH_FIBER", label: "More fiber" }, { id: "LOWER_CALORIE", label: "Fewer calories" },
  { id: "PROTEIN_MODERATE_CALORIE", label: "Protein without many calories" }, { id: "VEGAN", label: "Vegan" }, { id: "PLANT_BASED", label: "Vegetarian" },
  { id: "BALANCED", label: "Balanced" },
];

function RecCard({ r, i }: { r: Recommendation; i: number }) {
  const { add, setDraft, go } = useStore();
  const menu = useMenu();
  return (
    <li style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
      <span className="rec-n">{i + 1}</span>
      <div>
        <h3 className="h4">{r.title} <DietTags d={r.dietary} /></h3>
        <p>{r.explanation}</p>
        <p className="muted small">{describePizza(menu, r.pizza)}</p>
      </div>
      <div className="rec-acts">
        <Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "pizza", config: r.pizza }, e.currentTarget)}>Add · {money(r.quote?.price)}</Mag>
        <button className="link" onClick={() => { setDraft({ ...r.pizza, signatureType: null }); go("build"); }}>Open in the builder</button>
      </div>
    </li>
  );
}

function Recommendations() {
  const menu = useMenu();
  const [goals, setGoals] = useState<Goal[]>(["HIGH_PROTEIN"]);
  const [size, setSize] = useState<SizeId>("MEDIUM");
  const [maxKcal, setMaxKcal] = useState("");
  const [minProtein, setMinProtein] = useState("");
  const [avoid, setAvoid] = useState<string[]>([]);
  const num = (s: string) => (s.trim() && Number(s) > 0 ? Number(s) : undefined);
  const req = { goals, size, maxCaloriesPerSlice: num(maxKcal), minProteinPerSlice: num(minProtein), avoidIngredients: avoid.length ? avoid : undefined };
  const q = useApi((signal) => api.recommendations(req, signal), goals.length ? JSON.stringify(req) : null, 350);
  const toggle = (g: Goal) => setGoals((x) => (x.includes(g) ? x.filter((y) => y !== g) : [...x, g].slice(-3)));
  return (
    <section className="wrap recs" aria-labelledby="recs-h">
      <div className="recs-head">
        <h2 id="recs-h" className="h2">Picked for you</h2>
        <div className="chips" role="group" aria-label="Your goals (up to three)">
          {GOALS.map((g) => <button key={g.id} aria-pressed={goals.includes(g.id)} className={`chip ${goals.includes(g.id) ? "on" : ""}`} onClick={() => toggle(g.id)}>{g.label}</button>)}
        </div>
      </div>
      <details className="rec-filters">
        <summary>Size, limits and ingredients to avoid</summary>
        <div className="rf-grid">
          <label>Size<select value={size} onChange={(e) => setSize(e.target.value as SizeId)}>{menu.sizes.map((s) => <option key={s.name} value={s.name}>{s.displayName} {s.inches}″</option>)}</select></label>
          <label>Most kcal a slice<input inputMode="numeric" value={maxKcal} onChange={(e) => setMaxKcal(e.target.value.replace(/\D/g, ""))} placeholder="No limit" /></label>
          <label>At least this much protein a slice (g)<input inputMode="numeric" value={minProtein} onChange={(e) => setMinProtein(e.target.value.replace(/\D/g, ""))} placeholder="No minimum" /></label>
        </div>
        <fieldset className="tgroup"><legend>Leave these off</legend>
          <div className="chips">{toppingsFor(menu, size).map((t) => <button key={t.name} aria-pressed={avoid.includes(t.name)} className={`chip ${avoid.includes(t.name) ? "on" : ""}`} onClick={() => setAvoid((a) => (a.includes(t.name) ? a.filter((x) => x !== t.name) : [...a, t.name]))}>{t.name}</button>)}</div>
        </fieldset>
      </details>
      {!goals.length ? <p className="muted">Choose at least one goal.</p>
        : q.status === "error" ? <Problem title={q.error.unavailable ? "Recommendations are offline right now." : "Those limits didn't work."} retry={q.reload}>{q.error.unavailable ? "The menu and ordering still work. Try again in a moment." : q.error.message}</Problem>
        : !q.data ? <Loading>Looking through the menu</Loading>
        : !q.data.recommendations.length ? <p className="muted">Nothing on the menu meets all of that. Try loosening a limit or removing an ingredient from the avoid list.</p>
        : (
          <>
            <ol className="rec-list" key={JSON.stringify(req)} aria-busy={q.status === "loading"}>{q.data.recommendations.map((r, i) => <RecCard key={r.title + i} r={r} i={i} />)}</ol>
            <p className="est-line">{q.data.disclaimer}</p>
          </>
        )}
    </section>
  );
}

// ---------- Assistant ----------

interface Exchange { q: string; a?: ChatResponse; error?: string }

function Answer({ a }: { a: ChatResponse }) {
  const { add, setDraft, go } = useStore();
  const fmt = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();
  return (
    <>
      <p>{a.answer}</p>
      {a.comparison.length > 0 && (
        <table className="qa-t"><thead><tr><th scope="col">Per slice</th><th scope="col">kcal</th><th scope="col">Protein</th><th scope="col">Fiber</th></tr></thead>
          <tbody>{a.comparison.map((r) => <tr key={r.name}><th scope="row">{r.name}{r.dietary.vegan ? " (vegan)" : ""}</th><td>{fmt(r.perServing.kcal, 0)}</td><td>{fmt(r.perServing.protein_g)} g</td><td>{fmt(r.perServing.fiber_g)} g</td></tr>)}</tbody>
        </table>
      )}
      {a.suggestions.length > 0 && (
        <ul className="qa-sugs">
          {a.suggestions.map((s, i) => (
            <li key={i}>
              <b>{s.title}</b> <span className="muted">{fmt(s.perServing.kcal, 0)} kcal · {fmt(s.perServing.protein_g)} g protein · {fmt(s.perServing.fiber_g)} g fiber a slice</span>
              <div className="row-links">
                <button className="link" onClick={() => add({ kind: "pizza", config: s.pizza })}>Add to order · {money(s.quote?.price)}</button>
                <button className="link" onClick={() => { setDraft({ ...s.pizza, signatureType: null }); go("build"); }}>Open in the builder</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="qa-src">{a.source === "llm" ? `Worded by ${a.llm.model ?? "the language model"}; every number is calculated by TENZA.` : "Answered by TENZA's built-in rules."}</p>
    </>
  );
}

export default function Intelligence() {
  const menu = useMenu();
  const { draft, cart, ask, setAsk } = useStore();
  const reduce = useReducedMotion();
  const opts = useMemo(() => {
    const o: { name: string; c: PizzaConfig }[] = [
      { name: "Tibs Supreme", c: signatureConfig(menu, "TIBS_SUPREME") },
      { name: "Tsom Garden", c: signatureConfig(menu, "TSOM_GARDEN") },
    ];
    const seen = new Set(o.map((x) => JSON.stringify(x.c)));
    if (draft && !seen.has(JSON.stringify(draft))) { o.push({ name: "Your pizza", c: draft }); seen.add(JSON.stringify(draft)); }
    for (const i of cart) if (i.kind === "pizza" && !seen.has(JSON.stringify(i.config)) && o.length < 5) { o.push({ name: `${pizzaName(menu, i.config)} (in your order)`, c: i.config }); seen.add(JSON.stringify(i.config)); }
    return o;
  }, [draft, cart, menu]);
  const [sel, setSel] = useState(() => (draft ? Math.max(0, opts.findIndex((o) => JSON.stringify(o.c) === JSON.stringify(draft))) : 0));
  const [whole, setWhole] = useState(false);
  const t = opts[Math.min(sel, opts.length - 1)];
  const nut = usePizzaNutrition(t.c, 0);
  const status = useApi((signal) => api.aiStatus(signal), "status");

  const [log, setLog] = useState<Exchange[]>([]);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const history = (): ChatTurn[] => log.filter((x) => x.a).slice(-4).flatMap((x) => [{ role: "user", content: x.q }, { role: "assistant", content: x.a!.answer }] as ChatTurn[]);
  const send = async (raw: string) => {
    const text = raw.trim().slice(0, 800);
    if (!text || busy) return;
    setQ(""); setBusy(true);
    setLog((l) => [...l, { q: text }]);
    try {
      const a = await api.chat({ message: text, currentPizza: t.c, history: history() });
      setLog((l) => l.map((x, i) => (i === l.length - 1 ? { ...x, a } : x)));
    } catch (e) {
      const err = asApiError(e);
      setLog((l) => l.map((x, i) => (i === l.length - 1 ? { ...x, error: err.unavailable ? "TENZA Intelligence is offline right now. The menu and ordering still work." : err.message } : x)));
    } finally { setBusy(false); }
  };
  const asked = useRef(false); // StrictMode runs effects twice in development; ask once.
  useEffect(() => { if (ask && !asked.current) { asked.current = true; send(ask); setAsk(null); } }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }); }, [log, busy]);
  const r = nut.data;
  const m = r ? (whole ? r.whole : r.perServing) : undefined;
  const llm = status.data?.llm;

  return (
    <div className="intel">
      <header className="intel-head">
        <Photo k="D" className="intel-ph" parallax={60} reveal={false} credit={false} pos="center 30%" />
        <div className="wrap intel-copy">
          <p className="kicker">TENZA Intelligence</p>
          <h1 className="h1">Ask the kitchen.</h1>
          <p className="lede">What's in it, how much, and what to order for how you want to eat tonight.</p>
          <p className="est-line">
            Nutrition is calculated from USDA FoodData Central and TENZA's standard portions. It's an estimate, not medical or allergen advice.
            {status.data && (status.data.status === "DOWN" ? " The nutrition service is offline right now." : llm?.available ? ` Answers are worded by ${llm.model}.` : " The language model is off, so answers come from built-in rules.")}
          </p>
        </div>
      </header>
      <div className="wrap intel-grid">
        <section className="paper nut" aria-labelledby="nut-h">
          <h2 id="nut-h" className="h3">On the table</h2>
          <div className="seg" role="tablist" aria-label="Pizza to look at">{opts.map((o, i) => <button key={o.name + i} role="tab" aria-selected={i === sel} className={i === sel ? "on" : ""} onClick={() => setSel(i)}>{o.name}</button>)}</div>
          <div className="seg small" role="radiogroup" aria-label="Portion">
            <button role="radio" aria-checked={!whole} className={!whole ? "on" : ""} onClick={() => setWhole(false)}>A slice</button>
            <button role="radio" aria-checked={whole} className={whole ? "on" : ""} onClick={() => setWhole(true)}>The whole pizza</button>
          </div>
          {r && m ? (
            <div aria-busy={nut.status === "loading"}>
              <Rings m={m} unit={whole ? "whole" : "a slice"} />
              <p className="nut-d">{describePizza(menu, t.c)} <DietTags d={r.dietary} /></p>
              <NutrientTable report={m} caption={whole ? `Whole pizza, ${r.slices} slices, about ${Math.round(r.totalGrams)} g` : r.servingDescription} />
              {r.dietary.contains.length > 0 && <p className="muted small">Usually contains: {r.dietary.contains.join(", ")}. Ask the kitchen about allergies; we can't guarantee any dish is allergen-free.</p>}
              <Sources r={r} whole={whole} />
            </div>
          ) : nut.status === "error" ? (
            <Problem title="Nutrition is offline right now." retry={nut.reload}>{nut.error.unavailable ? "The nutrition service didn't answer. Ordering still works." : nut.error.message}</Problem>
          ) : <Loading>Weighing the ingredients</Loading>}
        </section>
        <section className="paper conv" aria-labelledby="conv-h">
          <h2 id="conv-h" className="h3">Ask about {t.name}</h2>
          <div className="log" aria-live="polite">
            {!log.length && <p className="log-empty">Ask about protein, fiber, vegan options, swaps or any ingredient. Answers use the pizza on the left.</p>}
            <AnimatePresence initial={false}>
              {log.map((x, i) => (
                <motion.article key={i} className="qa" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.2, 0.75, 0.15, 1] }}>
                  <p className="qa-q">{x.q}</p>
                  {x.a ? <Answer a={x.a} /> : x.error ? <p className="warn">{x.error}</p> : <Loading>thinking</Loading>}
                </motion.article>
              ))}
            </AnimatePresence>
            <div ref={end} />
          </div>
          <div className="sugs">{["Which pizza has the most protein?", "Build me a high-fiber vegan pizza", "Compare Tibs Supreme and Tsom Garden", "What if I add extra tofu?", "What is berbere?"].map((s) => <button key={s} className="chip" disabled={busy} onClick={() => send(s)}>{s}</button>)}</div>
          <form className="askf" onSubmit={(e) => { e.preventDefault(); send(q); }}>
            <label htmlFor="askq" className="sr">Your question</label>
            <input id="askq" value={q} maxLength={800} onChange={(e) => setQ(e.target.value)} placeholder="Ask about ingredients, nutrition or swaps" autoComplete="off" />
            <button type="submit" className="mag solid" disabled={!q.trim() || busy}><span className="mag-in">Ask</span></button>
          </form>
        </section>
      </div>
      <Recommendations />
    </div>
  );
}
