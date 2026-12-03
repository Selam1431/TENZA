import React, { useEffect, useMemo, useRef, useState } from "react";
import { Photo } from "../atmos";
import { Count, Mag, reduced } from "../motion";
import { useStore } from "../store";
import { CRUSTS, Config, Macro, SAUCES, SIGS, SIZES, describe, isPlant, money, nutrition, perSlice, price, topping } from "../data";

const DV = { protein: 50, carbs: 275, fat: 78, fiber: 28 };
const RINGS: { k: keyof typeof DV; label: string; c: string }[] = [
  { k: "protein", label: "Protein", c: "var(--burgundy-l)" }, { k: "carbs", label: "Carbohydrates", c: "var(--amber)" },
  { k: "fat", label: "Fat", c: "var(--orange)" }, { k: "fiber", label: "Fiber", c: "var(--olive)" },
];

function Rings({ m, unit }: { m: Macro; unit: string }) {
  return (
    <div className="rings">
      <div className="rings-fig">
        <svg viewBox="0 0 240 240" aria-hidden>
          {RINGS.map((r, i) => { const R = 108 - i * 20, C = 2 * Math.PI * R, f = Math.min(1, m[r.k] / DV[r.k]); return (
            <g key={r.k}><circle cx="120" cy="120" r={R} className="ring-bg" /><circle cx="120" cy="120" r={R} className="ring-fg" stroke={r.c} strokeDasharray={C} strokeDashoffset={C * (1 - f)} transform="rotate(-90 120 120)" /></g>); })}
        </svg>
        <div className="rings-c"><b><Count value={m.kcal} /></b><span>kcal {unit}</span></div>
      </div>
      <dl className="rings-l">{RINGS.map((r) => <div key={r.k}><dt><i style={{ background: r.c }} />{r.label}</dt><dd><Count value={m[r.k]} decimals={r.k === "fiber" ? 1 : 0} /> g <small>{Math.round((m[r.k] / DV[r.k]) * 100)}% DV</small></dd></div>)}</dl>
    </div>
  );
}

function Sources({ c }: { c: Config }) {
  const f = SIZES.find((s) => s.id === c.size)!.factor;
  const rows: [string, number][] = [
    [CRUSTS.find((x) => x.id === c.crust)!.name + " crust", CRUSTS.find((x) => x.id === c.crust)!.m.kcal],
    ...(c.stuffed ? [["Stuffed crust", 380] as [string, number]] : []),
    ...c.sauces.map((s) => [SAUCES.find((x) => x.id === s)!.name, SAUCES.find((x) => x.id === s)!.m.kcal] as [string, number]),
    ...c.toppings.map((t) => [t.name + (t.extra ? " ×2" : ""), topping(t.name).m.kcal * (t.extra ? 1.6 : 1)] as [string, number]),
  ].filter((r) => r[1] > 4).map(([n, k]) => [n, k * f] as [string, number]).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] || 1, tot = rows.reduce((s, r) => s + r[1], 0);
  return (
    <div className="srcs"><h3 className="h4">Where the calories come from</h3>
      {rows.map(([n, k]) => <div className="src" key={n}><span>{n}</span><div className="bar"><i style={{ width: `${(k / max) * 100}%` }} /></div><em>{Math.round((k / tot) * 100)}%</em></div>)}
    </div>
  );
}

type Goal = "protein" | "plant" | "light" | "fiber";
const GOALS: { id: Goal; label: string }[] = [{ id: "protein", label: "More protein" }, { id: "plant", label: "Plant-based, fasting day" }, { id: "light", label: "Lighter" }, { id: "fiber", label: "More fiber" }];
const T = SIGS.TIBS_SUPREME.config, S = SIGS.TSOM_GARDEN.config;
const pk = (...n: string[]) => n.map((name) => ({ name, extra: false }));
const CANDS: { name: string; c: Config; why: Partial<Record<Goal, string>> }[] = [
  { name: "Tibs Supreme", c: T, why: { protein: "Seasoned beef and mozzarella" } },
  { name: "Tsom Garden", c: S, why: { plant: "No meat or dairy at all", light: "No cheese keeps it light", fiber: "Six vegetables" } },
  { name: "Tibs on thin crust", c: { ...T, signature: undefined, crust: "THIN" }, why: { light: "Same toppings, a lighter base", protein: "Keeps the beef" } },
  { name: "Tibs with chicken", c: { ...T, signature: undefined, toppings: [...T.toppings, ...pk("Chicken")] }, why: { protein: "Beef and chicken together" } },
  { name: "Tsom on cauliflower", c: { ...S, signature: undefined, crust: "CAULIFLOWER" }, why: { plant: "Still plant-based", light: "Cauliflower crust and no cheese", fiber: "Cauliflower base plus vegetables" } },
  { name: "Garden and feta", c: { size: "MEDIUM", crust: "THIN", stuffed: false, sauces: ["MARINARA"], sides: [], toppings: pk("Spinach", "Tomatoes", "Olives", "Red Onions", "Feta") }, why: { light: "Thin crust, a little feta", fiber: "Spinach, olives and tomatoes" } },
  { name: "Chicken and ricotta", c: { size: "MEDIUM", crust: "REGULAR", stuffed: false, sauces: ["PESTO"], sides: [], toppings: pk("Chicken", "Ricotta", "Spinach", "Tomatoes") }, why: { protein: "Chicken and ricotta on pesto" } },
];
const score = (g: Goal, c: Config) => { const m = perSlice(c); return g === "protein" ? m.protein : g === "plant" ? (isPlant(c) ? 1000 - m.kcal : -1) : g === "light" ? -m.kcal : m.fiber; };
const metric = (g: Goal, c: Config) => { const m = perSlice(c); return g === "protein" ? `${m.protein.toFixed(0)} g protein` : g === "fiber" ? `${m.fiber.toFixed(1)} g fiber` : `${Math.round(m.kcal)} kcal`; };

interface Ans { q: string; p: string[]; rows?: [string, string][]; acts?: { label: string; run: () => void }[] }
const GLOSS: Record<string, string> = {
  berbere: "Berbere is the red spice blend at the heart of Ethiopian cooking: dried chili with fenugreek, ginger, garlic and korarima (Ethiopian cardamom). It's warm first and hot second. Tibs Supreme gets a dusting after the bake.",
  tibs: "Tibs (ጥብስ) is Ethiopian seared meat, cooked fast in a hot pan with onion, peppers, rosemary and chili. Our Tibs Supreme carries those flavours on a pizza.",
  tsom: "Tsom (ጾም) means fasting. On Ethiopian Orthodox fasting days people eat no meat, dairy or eggs, which is why Tsom Garden has no cheese.",
  cauliflower: "The cauliflower crust is the lightest base on the menu, with more fat but far fewer carbohydrates than the regular crust.",
  rosemary: "Rosemary is the classic herb for tibs; in Amharic it's often called 'the leaf for tibs'.",
};

function useEngine(t: { name: string; c: Config }) {
  const { add, setDraft, go } = useStore();
  const open = (c: Config) => ({ label: "Open in the builder", run: () => { setDraft(c); go("build"); } });
  return (raw: string): Ans => {
    const q = raw.trim(), s = q.toLowerCase(), c = t.c, m = perSlice(c);
    for (const [k, v] of Object.entries(GLOSS)) if (s.includes(k) && /what|tell|mean|explain|is /.test(s)) return { q, p: [v] };
    if (/tell me about|this pizza|analy/.test(s)) return { q, p: [`${t.name}: about ${Math.round(m.kcal)} kcal, ${m.protein.toFixed(0)} g protein, ${m.carbs.toFixed(0)} g carbohydrates, ${m.fat.toFixed(0)} g fat and ${m.fiber.toFixed(1)} g fiber a slice (estimated).`, isPlant(c) ? "It's fully plant-based, so it fits a fasting day." : "It contains meat or dairy, so it doesn't fit a fasting day as it is.", c.crust === "REGULAR" || c.crust === "THICK" ? "For a lighter slice, the thin or cauliflower crust makes the biggest difference." : "It's already on one of our lighter crusts."], acts: [open(c)] };
    if (/protein|muscle|gym/.test(s)) { const b = [...CANDS].sort((a, z) => score("protein", z.c) - score("protein", a.c)).slice(0, 3); return { q, p: ["By estimated protein per medium slice:"], rows: b.map((x) => [x.name, `${perSlice(x.c).protein.toFixed(0)} g · ${Math.round(perSlice(x.c).kcal)} kcal`]), acts: [{ label: `Add ${b[0].name}`, run: () => add({ kind: "pizza", config: b[0].c }) }] }; }
    if (/fast|tsom|vegan|plant|dairy|meat/.test(s)) return { q, p: ["Tsom Garden is made for fasting days: no meat, dairy or eggs, on an olive oil base. If you build your own, skip the cheese and meat, choose marinara, BBQ, buffalo or olive oil, and leave off stuffed crust and parmesan."], rows: [["Tsom Garden", `${Math.round(perSlice(S).kcal)} kcal a slice`], ["Tsom on cauliflower crust", `${Math.round(perSlice(CANDS[4].c).kcal)} kcal a slice`]], acts: [{ label: "Add Tsom Garden", run: () => add({ kind: "pizza", config: S }) }] };
    if (/light|calor|kcal|less/.test(s)) { const l: Config = { ...c, signature: undefined, crust: "THIN", stuffed: false, toppings: c.toppings.map((x) => ({ ...x, extra: false })) }; return { q, p: [`Moving ${t.name} to thin crust (and dropping any extras) takes a slice from about ${Math.round(m.kcal)} to ${Math.round(perSlice(l).kcal)} kcal, with every topping kept.`], acts: [open(l)] }; }
    if (/fib(er|re)/.test(s)) return { q, p: ["Vegetables and the cauliflower crust add the most fiber."], rows: [...CANDS].sort((a, z) => score("fiber", z.c) - score("fiber", a.c)).slice(0, 3).map((x) => [x.name, `${perSlice(x.c).fiber.toFixed(1)} g fiber`]) };
    if (/swap|instead|replace|substitut/.test(s)) { const r: [string, string][] = []; if (c.toppings.some((x) => x.name === "Mozzarella")) r.push(["Mozzarella", "Feta or goat cheese: less of it, more flavour"]); if (c.toppings.some((x) => x.name === "Seasoned Beef")) r.push(["Seasoned beef", "Chicken: more protein, less fat"]); if (c.crust !== "THIN") r.push([CRUSTS.find((x) => x.id === c.crust)!.name + " crust", "Thin or cauliflower"]); if (c.sauces.includes("ALFREDO")) r.push(["Alfredo", "Marinara, about a third of the calories"]); if (!r.length) r.push(["Olive oil", "Marinara, for fewer calories"]); return { q, p: [`Swaps for ${t.name}:`], rows: r }; }
    if (/gluten|allerg|celiac|nut/.test(s)) return { q, p: ["This prototype has no verified allergen data. Pesto usually contains nuts and cheese contains milk. Please ask the kitchen before ordering if you have an allergy."] };
    return { q, p: ["I can estimate what's in any pizza, suggest one for a goal, offer swaps, and explain ingredients like berbere or tibs.", "Try: “more protein”, “I'm fasting today”, “make it lighter”, or “what can I swap?”"] };
  };
}

export default function Intelligence() {
  const { draft, cart, ask, setAsk, add, setDraft, go } = useStore();
  const opts = useMemo(() => {
    const o: { name: string; c: Config }[] = [{ name: "Tibs Supreme", c: T }, { name: "Tsom Garden", c: S }];
    if (draft) o.push({ name: "Your pizza", c: draft });
    cart.forEach((i) => { if (i.kind === "pizza" && !o.some((x) => describe(x.c) === describe(i.config)) && o.length < 5) o.push({ name: i.config.signature ? SIGS[i.config.signature].name : "From your order", c: i.config }); });
    return o;
  }, [draft, cart]);
  const [sel, setSel] = useState(draft ? 2 : 0);
  const [whole, setWhole] = useState(false);
  const [goal, setGoal] = useState<Goal>("protein");
  const t = opts[Math.min(sel, opts.length - 1)];
  const engine = useEngine(t);
  const [log, setLog] = useState<Ans[]>([]); const [busy, setBusy] = useState(false); const [q, setQ] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const send = (x: string) => { if (!x.trim() || busy) return; setQ(""); setBusy(true); setTimeout(() => { setLog((l) => [...l, engine(x)]); setBusy(false); }, reduced() ? 0 : 850); };
  useEffect(() => { if (ask) { send(ask); setAsk(null); } }, []);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: reduced() ? "auto" : "smooth" }); }, [log.length, busy]);
  const m = whole ? nutrition(t.c) : perSlice(t.c);
  const recs = CANDS.filter((x) => x.why[goal] && score(goal, x.c) > -1).sort((a, b) => score(goal, b.c) - score(goal, a.c)).slice(0, 3);

  return (
    <div className="intel">
      <header className="intel-head">
        <Photo k="D" className="intel-ph" parallax={60} reveal={false} credit={false} pos="center 30%" />
        <div className="wrap intel-copy">
          <p className="kicker">TENZA Intelligence</p>
          <h1 className="h1">Ask the kitchen.</h1>
          <p className="lede">What's in it, how much, and what to order for how you eat tonight.</p>
          <p className="est-line">All figures are illustrative estimates from mock data, not verified nutrition information.</p>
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
          <Rings m={m} unit={whole ? "whole" : "a slice"} />
          <p className="nut-d">{describe(t.c)}</p>
          <Sources c={t.c} />
        </section>
        <section className="paper conv" aria-labelledby="conv-h">
          <h2 id="conv-h" className="h3">Ask about {t.name}</h2>
          <div className="log" aria-live="polite">
            {!log.length && !busy && <p className="log-empty">Ask about protein, fasting days, swaps or any ingredient. Answers use the pizza on the left.</p>}
            {log.map((a, i) => (
              <article key={i} className="qa">
                <p className="qa-q">{a.q}</p>
                {a.p.map((p, j) => <p key={j}>{p}</p>)}
                {a.rows && <table className="qa-t"><tbody>{a.rows.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody></table>}
                {a.acts && <div className="row-links">{a.acts.map((x) => <button key={x.label} className="link" onClick={x.run}>{x.label}</button>)}</div>}
              </article>
            ))}
            {busy && <p className="steam" aria-label="Thinking"><i /><i /><i /> thinking</p>}
            <div ref={end} />
          </div>
          <div className="sugs">{["More protein", "I'm fasting today", "Make it lighter", "What can I swap?", "What is berbere?"].map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}</div>
          <form className="askf" onSubmit={(e) => { e.preventDefault(); send(q); }}>
            <label htmlFor="askq" className="sr">Your question</label>
            <input id="askq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about ingredients, nutrition or swaps" autoComplete="off" />
            <button type="submit" className="mag solid" disabled={!q.trim() || busy}><span className="mag-in">Ask</span></button>
          </form>
        </section>
      </div>
      <section className="wrap recs">
        <div className="recs-head">
          <h2 className="h2">Picked for you</h2>
          <div className="chips" role="radiogroup" aria-label="Your goal">{GOALS.map((g) => <button key={g.id} role="radio" aria-checked={goal === g.id} className={`chip ${goal === g.id ? "on" : ""}`} onClick={() => setGoal(g.id)}>{g.label}</button>)}</div>
        </div>
        <ol className="rec-list" key={goal}>
          {recs.map((r, i) => (
            <li key={r.name} style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
              <span className="rec-n">{i + 1}</span>
              <div><h3 className="h4">{r.name}</h3><p>{r.why[goal]} · <b>{metric(goal, r.c)}</b> a slice, est.</p></div>
              <div className="rec-acts"><Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "pizza", config: r.c }, e.currentTarget)}>Add · {money(price(r.c))}</Mag><button className="link" onClick={() => { setDraft(r.c); go("build"); }}>Customize</button></div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
