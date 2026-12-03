import React, { useEffect, useState } from "react";
import { Photo } from "../atmos";
import { Mag, Count } from "../motion";
import { useStore } from "../store";
import { label, money, signatureConfig, sizeOf, toppingsFor, useMenu } from "../menu";
import type { PizzaConfig, ToppingCategory } from "../api/types";
import { CATEGORY_LABEL, CATEGORY_ORDER, CRUST_NOTES, PHOTOS } from "../content";
import { DietTags, usePizzaNutrition, usePizzaQuote } from "../shared";

const STEPS = ["Size", "Crust", "Sauce", "Toppings", "Finish"] as const;
type Step = (typeof STEPS)[number];
export const START: PizzaConfig = { signatureType: null, size: "MEDIUM", crust: "REGULAR", stuffedCrust: false, toppings: [], sauces: ["MARINARA"], sides: [] };

export default function Builder() {
  const menu = useMenu();
  const { draft, setDraft, add, go, setAsk } = useStore();
  const [c, setC] = useState<PizzaConfig>(() => (draft ? { ...draft, signatureType: null } : START));
  const [step, setStep] = useState<Step>("Size");
  const [hist, setHist] = useState<PizzaConfig[]>([]);
  useEffect(() => { if (draft) setDraft(null); }, []);
  const quote = usePizzaQuote(c);
  const nut = usePizzaNutrition(c);

  const set = (p: Partial<PizzaConfig>) => { setHist((h) => [...h.slice(-30), c]); setC((x) => ({ ...x, ...p })); };
  const undo = () => { if (!hist.length) return; setC(hist[hist.length - 1]); setHist((h) => h.slice(0, -1)); };
  const has = (n: string) => c.toppings.find((t) => t.name === n);
  const toggle = (n: string) => set({ toppings: has(n) ? c.toppings.filter((t) => t.name !== n) : [...c.toppings, { name: n, extra: false }] });
  const extra = (n: string) => set({ toppings: has(n) ? c.toppings.map((t) => (t.name === n ? { ...t, extra: !t.extra } : t)) : [...c.toppings, { name: n, extra: true }] });
  const flip = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const size = sizeOf(menu, c.size);
  const sorted = [...menu.sizes].sort((a, b) => a.inches - b.inches);
  const scale = 0.64 + (0.36 * (sorted.findIndex((s) => s.name === c.size))) / Math.max(1, sorted.length - 1);
  const tops = toppingsFor(menu, c.size);
  const priced = (cat: ToppingCategory) => tops.find((t) => t.category === cat);
  const labels = c.toppings.map((t) => t.name + (t.extra ? " ×2" : ""));
  const ps = nut.data?.perServing;
  const priceStale = quote.status !== "ready";

  return (
    <div className="builder">
      <div className="b-stage">
        <div className="b-plate" style={{ "--s": scale } as React.CSSProperties}>
          <Photo k="N" className="round b-ph" reveal={false} tilt={10} credit={false} />
          <ol className="b-ring" aria-label="Your toppings">
            {labels.map((l, k) => <li key={l} style={{ "--a": `${(k / Math.max(labels.length, 1)) * 360 - 90}deg` } as React.CSSProperties}><span>{l}</span></li>)}
          </ol>
        </div>
        <p className="b-meta-line">{size.displayName} · {size.inches} inches · {label(menu.crusts, c.crust)} crust{c.stuffedCrust ? ", stuffed" : ""}</p>
        <p className="b-photo-note">Reference photo · {PHOTOS.N.by} / Unsplash</p>
      </div>

      <div className="b-panel">
        <header className="b-head">
          <h1 className="h2">Build your own</h1>
          <div className="b-tools"><button className="link" onClick={undo} disabled={!hist.length}>Undo</button><button className="link" onClick={() => set(START)}>Start over</button></div>
        </header>
        <nav className="b-steps" aria-label="Steps">
          {STEPS.map((s, k) => <button key={s} aria-current={step === s ? "step" : undefined} className={step === s ? "on" : ""} onClick={() => setStep(s)}><i>{k + 1}</i>{s}</button>)}
        </nav>

        <div className="b-body" key={step}>
          {step === "Size" && (
            <div className="opts">
              {sorted.map((s) => (
                <button key={s.name} className={`opt ${c.size === s.name ? "on" : ""}`} aria-pressed={c.size === s.name} onClick={() => set({ size: s.name })}>
                  <span className="dial" style={{ "--k": s.inches / sorted[sorted.length - 1].inches } as React.CSSProperties} aria-hidden />
                  <b>{s.displayName}</b><span>{s.inches} inches</span><em>{money(s.basePrice)}</em>
                </button>
              ))}
            </div>
          )}
          {step === "Crust" && (
            <>
              <div className="opts two">
                {menu.crusts.map((x) => <button key={x.name} className={`opt ${c.crust === x.name ? "on" : ""}`} aria-pressed={c.crust === x.name} onClick={() => set({ crust: x.name })}><b>{x.displayName}</b><span>{CRUST_NOTES[x.name] ?? ""}</span></button>)}
              </div>
              <label className="switch"><input type="checkbox" checked={c.stuffedCrust} onChange={(e) => set({ stuffedCrust: e.target.checked })} /><span className="sw" aria-hidden /><span><b>Stuffed crust</b> · cheese sealed into the edge</span></label>
            </>
          )}
          {step === "Sauce" && (
            <>
              <p className="hint">Choose one, or layer a few.</p>
              <div className="chips">{menu.sauces.map((x) => <button key={x.name} className={`chip ${c.sauces.includes(x.name) ? "on" : ""}`} aria-pressed={c.sauces.includes(x.name)} onClick={() => set({ sauces: flip(c.sauces, x.name) })}>{x.displayName}</button>)}</div>
            </>
          )}
          {step === "Toppings" && (
            <>
              <p className="hint">
                On a {size.displayName.toLowerCase()}:{" "}
                {CATEGORY_ORDER.filter((cat) => priced(cat)).map((cat, k, all) => {
                  const t = priced(cat)!;
                  return <span key={cat}>{CATEGORY_LABEL[cat].split(",")[0].toLowerCase()} {t.regularPrice ? money(t.regularPrice) : "free"}{t.extraPrice ? ` (×2 adds ${money(t.extraPrice)})` : ""}{k < all.length - 1 ? "; " : "."}</span>;
                })}
              </p>
              {CATEGORY_ORDER.filter((cat) => priced(cat)).map((cat) => (
                <fieldset key={cat} className="tgroup">
                  <legend>{CATEGORY_LABEL[cat]}</legend>
                  <div className="tiles">
                    {tops.filter((t) => t.category === cat).map((t) => {
                      const on = has(t.name);
                      return (
                        <div key={t.name} className={`tile ${on ? "on" : ""}`}>
                          <button className="tile-main" aria-pressed={!!on} onClick={() => toggle(t.name)}>
                            <b>{t.name}</b><small>{t.regularPrice ? money(t.regularPrice) : "Free"}</small>
                          </button>
                          <button className={`tile-x ${on?.extra ? "on" : ""}`} aria-pressed={!!on?.extra} aria-label={`Extra ${t.name}`} onClick={() => extra(t.name)}>×2</button>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </>
          )}
          {step === "Finish" && (
            <>
              <p className="hint">On the side, at no charge.</p>
              <div className="chips">{menu.sides.map((x) => <button key={x.name} className={`chip ${c.sides.includes(x.name) ? "on" : ""}`} aria-pressed={c.sides.includes(x.name)} onClick={() => set({ sides: flip(c.sides, x.name) })}>{x.displayName}</button>)}</div>
              <div className="summary">
                <h2 className="h3">Your pizza</h2>
                <p>{size.displayName} {size.inches}″ on {label(menu.crusts, c.crust).toLowerCase()} crust{c.stuffedCrust ? ", stuffed" : ""}.</p>
                <p>{c.sauces.length ? c.sauces.map((x) => label(menu.sauces, x)).join(" and ") : "No sauce"}{c.toppings.length ? ", with " + labels.join(", ").toLowerCase() : ""}.</p>
                {nut.data && <NutrientTable report={nut.data.perServing} caption={nut.data.servingDescription} />}
                <p className="muted">Starting from a signature instead? <button className="link" onClick={() => set({ ...signatureConfig(menu, "TIBS_SUPREME", c.size), signatureType: null })}>Load Tibs Supreme</button> or <button className="link" onClick={() => set({ ...signatureConfig(menu, "TSOM_GARDEN", c.size), signatureType: null })}>Tsom Garden</button></p>
              </div>
            </>
          )}
        </div>

        <footer className="b-foot">
          <div>
            <p className={`b-price ${priceStale ? "stale" : ""}`} aria-live="polite" aria-busy={priceStale}>
              {quote.data ? <>$<Count value={quote.data.price} decimals={2} /></> : quote.status === "error" ? "Price unavailable" : "…"}
            </p>
            {quote.status === "error" && <p className="b-meta warn">{quote.error.message}</p>}
            <p className="b-meta">
              {ps ? <><Count value={ps.kcal} /> kcal · <Count value={ps.protein_g} decimals={1} /> g protein · <Count value={ps.fiber_g} decimals={1} /> g fiber a slice <span className="est">USDA estimate</span></>
                : nut.status === "error" ? "Nutrition estimates are offline" : "Working out the nutrition…"}
              <DietTags d={nut.data?.dietary} />
            </p>
          </div>
          <div className="b-acts">
            {step !== "Finish" && <button className="link" onClick={() => setStep(STEPS[STEPS.indexOf(step) + 1])}>Next: {STEPS[STEPS.indexOf(step) + 1]}</button>}
            <Mag onClick={(e) => add({ kind: "pizza", config: c }, e.currentTarget)} disabled={quote.status === "error"}>Add to order</Mag>
          </div>
        </footer>
        <button className="b-ask" onClick={() => { setDraft(c); setAsk("Tell me about this pizza"); go("intelligence"); }}>Ask TENZA Intelligence about this pizza</button>
      </div>
    </div>
  );
}

const NUTRIENTS: [keyof import("../api/types").Nutrients, string, string, number][] = [
  ["kcal", "Calories", "kcal", 0], ["protein_g", "Protein", "g", 1], ["carbs_g", "Carbohydrates", "g", 1], ["fiber_g", "Fiber", "g", 1],
  ["sugar_g", "Sugars", "g", 1], ["fat_g", "Fat", "g", 1], ["saturated_fat_g", "Saturated fat", "g", 1], ["sodium_mg", "Sodium", "mg", 0],
];

export function NutrientTable({ report, caption }: { report: import("../api/types").Nutrients; caption: string }) {
  return (
    <table className="ntable">
      <caption>{caption}</caption>
      <tbody>{NUTRIENTS.map(([k, name, unit, d]) => <tr key={k}><th scope="row">{name}</th><td>{report[k].toFixed(d)} {unit}</td></tr>)}</tbody>
    </table>
  );
}
