import React, { useEffect, useState } from "react";
import { Photo } from "../atmos";
import { Mag, Count } from "../motion";
import { useStore } from "../store";
import { CAT_PRICE, CRUSTS, Category, Config, SAUCES, SIDES, SIGS, SIZES, TOPPINGS, money, perSlice, price, sizeIdx, toppingPrice, isPlant } from "../data";

const START: Config = { size: "MEDIUM", crust: "REGULAR", stuffed: false, toppings: [], sauces: ["MARINARA"], sides: [] };
const STEPS = ["Size", "Crust", "Sauce", "Toppings", "Finish"] as const;
type Step = (typeof STEPS)[number];
const CAT_LABEL: Record<Category, string> = { MEAT: "Meat", CHEESE: "Cheese", REGULAR: "Vegetables, herbs and more" };

export default function Builder() {
  const { draft, setDraft, add, go, setAsk } = useStore();
  const [c, setC] = useState<Config>(() => draft ? { ...draft, signature: undefined } : START);
  const [step, setStep] = useState<Step>("Size");
  const [hist, setHist] = useState<Config[]>([]);
  useEffect(() => { if (draft) setDraft(null); }, []);
  const set = (p: Partial<Config>) => { setHist((h) => [...h.slice(-30), c]); setC((x) => ({ ...x, ...p })); };
  const undo = () => { if (!hist.length) return; setC(hist[hist.length - 1]); setHist((h) => h.slice(0, -1)); };
  const has = (n: string) => c.toppings.find((t) => t.name === n);
  const toggle = (n: string) => set({ toppings: has(n) ? c.toppings.filter((t) => t.name !== n) : [...c.toppings, { name: n, extra: false }] });
  const extra = (n: string) => set({ toppings: has(n) ? c.toppings.map((t) => (t.name === n ? { ...t, extra: !t.extra } : t)) : [...c.toppings, { name: n, extra: true }] });
  const flip = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const i = sizeIdx(c.size), ps = perSlice(c), total = price(c);
  const scale = [0.64, 0.82, 1][i];
  const labels = c.toppings.map((t) => t.name + (t.extra ? " ×2" : ""));

  return (
    <div className="builder">
      <div className="b-stage">
        <div className="b-plate" style={{ "--s": scale } as React.CSSProperties}>
          <Photo k="N" className="round b-ph" reveal={false} tilt={10} credit={false} />
          <ol className="b-ring" aria-label="Your toppings">
            {labels.map((l, k) => <li key={l} style={{ "--a": `${(k / Math.max(labels.length, 1)) * 360 - 90}deg` } as React.CSSProperties}><span>{l}</span></li>)}
          </ol>
        </div>
        <p className="b-meta-line">{SIZES[i].name} · {SIZES[i].inches} inches · {CRUSTS.find((x) => x.id === c.crust)!.name} crust{c.stuffed ? ", stuffed" : ""}</p>
        <p className="b-photo-note">Reference photo · Aurélien Lemasson-Théobald / Unsplash</p>
      </div>

      <div className="b-panel">
        <header className="b-head">
          <h1 className="h2">Build your own</h1>
          <div className="b-tools"><button className="link" onClick={undo} disabled={!hist.length}>Undo</button><button className="link" onClick={() => set(START)}>Start over</button></div>
        </header>
        <nav className="b-steps" aria-label="Steps">
          {STEPS.map((s, k) => <button key={s} aria-current={step === s} className={step === s ? "on" : ""} onClick={() => setStep(s)}><i>{k + 1}</i>{s}</button>)}
        </nav>

        <div className="b-body" key={step}>
          {step === "Size" && (
            <div className="opts">
              {SIZES.map((s) => (
                <button key={s.id} className={`opt ${c.size === s.id ? "on" : ""}`} aria-pressed={c.size === s.id} onClick={() => set({ size: s.id })}>
                  <span className="dial" style={{ "--k": s.inches / 16 } as React.CSSProperties} aria-hidden />
                  <b>{s.name}</b><span>{s.inches} inches · {s.slices} slices</span><em>{money(s.price)}</em>
                </button>
              ))}
            </div>
          )}
          {step === "Crust" && (
            <>
              <div className="opts two">
                {CRUSTS.map((x) => <button key={x.id} className={`opt ${c.crust === x.id ? "on" : ""}`} aria-pressed={c.crust === x.id} onClick={() => set({ crust: x.id })}><b>{x.name}</b><span>{x.note}</span></button>)}
              </div>
              <label className="switch"><input type="checkbox" checked={c.stuffed} onChange={(e) => set({ stuffed: e.target.checked })} /><span className="sw" aria-hidden /><span><b>Stuffed crust</b> · cheese sealed into the edge</span></label>
            </>
          )}
          {step === "Sauce" && (
            <>
              <p className="hint">Choose one, or layer a few.</p>
              <div className="chips">{SAUCES.map((x) => <button key={x.id} className={`chip ${c.sauces.includes(x.id) ? "on" : ""}`} aria-pressed={c.sauces.includes(x.id)} onClick={() => set({ sauces: flip(c.sauces, x.id) })}>{x.name}</button>)}</div>
            </>
          )}
          {step === "Toppings" && (
            <>
              <p className="hint">On a {SIZES[i].name.toLowerCase()}: meat {money(CAT_PRICE.MEAT.reg[i])}, cheese {money(CAT_PRICE.CHEESE.reg[i])}, everything else free. ×2 adds {money(CAT_PRICE.MEAT.extra[i])} for meat, {money(CAT_PRICE.CHEESE.extra[i])} for cheese.</p>
              {(["MEAT", "CHEESE", "REGULAR"] as Category[]).map((cat) => (
                <fieldset key={cat} className="tgroup">
                  <legend>{CAT_LABEL[cat]}</legend>
                  <div className="tiles">
                    {TOPPINGS.filter((t) => t.cat === cat).map((t) => {
                      const on = has(t.name);
                      return (
                        <div key={t.name} className={`tile ${on ? "on" : ""}`}>
                          <button className="tile-main" aria-pressed={!!on} onClick={() => toggle(t.name)}>
                            <b>{t.name}</b><small>{toppingPrice(t.name, c.size, false) ? money(toppingPrice(t.name, c.size, false)) : "Free"}</small>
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
              <div className="chips">{SIDES.map((x) => <button key={x.id} className={`chip ${c.sides.includes(x.id) ? "on" : ""}`} aria-pressed={c.sides.includes(x.id)} onClick={() => set({ sides: flip(c.sides, x.id) })}>{x.name}</button>)}</div>
              <div className="summary">
                <h2 className="h3">Your pizza</h2>
                <p>{SIZES[i].name} {SIZES[i].inches}″ on {CRUSTS.find((x) => x.id === c.crust)!.name.toLowerCase()} crust{c.stuffed ? ", stuffed" : ""}.</p>
                <p>{c.sauces.length ? c.sauces.map((x) => SAUCES.find((y) => y.id === x)!.name).join(" and ") : "No sauce"}{c.toppings.length ? ", with " + labels.join(", ").toLowerCase() : ""}.</p>
                <p className="muted">Starting from a signature instead? <button className="link" onClick={() => set({ ...SIGS.TIBS_SUPREME.config, signature: undefined, size: c.size })}>Load Tibs Supreme</button> or <button className="link" onClick={() => set({ ...SIGS.TSOM_GARDEN.config, signature: undefined, size: c.size })}>Tsom Garden</button></p>
              </div>
            </>
          )}
        </div>

        <footer className="b-foot">
          <div>
            <p className="b-price" aria-live="polite">$<Count value={total} decimals={2} /></p>
            <p className="b-meta"><Count value={ps.kcal} /> kcal · <Count value={ps.protein} /> g protein a slice <span className="est">estimate</span>{isPlant(c) && <span className="tag-g">Fits a fasting day</span>}</p>
          </div>
          <div className="b-acts">
            {step !== "Finish" && <button className="link" onClick={() => setStep(STEPS[STEPS.indexOf(step) + 1])}>Next: {STEPS[STEPS.indexOf(step) + 1]}</button>}
            <Mag onClick={(e) => add({ kind: "pizza", config: c }, e.currentTarget)}>Add to order</Mag>
          </div>
        </footer>
        <button className="b-ask" onClick={() => { setDraft(c); setAsk("Tell me about this pizza"); go("intelligence"); }}>Ask TENZA Intelligence about this pizza</button>
      </div>
    </div>
  );
}
