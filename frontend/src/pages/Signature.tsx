import { useState } from "react";
import { Photo } from "../atmos";
import { Mag, Reveal, Mesob, Diamond, StitchBand, Count } from "../motion";
import { useStore } from "../store";
import { label, money, signature, signatureConfig, useMenu } from "../menu";
import type { SigType, SizeId } from "../api/types";
import { SIG_ROUTE, SIG_TEXT } from "../content";
import { DietTags, SliceLine, usePizzaNutrition } from "../shared";

function Sizes({ type, sz, setSz, name }: { type: SigType; sz: SizeId; setSz: (s: SizeId) => void; name: string }) {
  const menu = useMenu();
  const s = signature(menu, type);
  return (
    <div className="sizes" role="radiogroup" aria-label={`${name} size`}>
      {menu.sizes.map((z) => (
        <button key={z.name} role="radio" aria-checked={sz === z.name} className={sz === z.name ? "on" : ""} onClick={() => setSz(z.name)}>
          {z.displayName} {z.inches}″<b>{money(s.pricesBySize[z.name])}</b>
        </button>
      ))}
    </div>
  );
}

export function SigSpread({ type, flip = false }: { type: SigType; flip?: boolean }) {
  const menu = useMenu();
  const s = signature(menu, type), st = SIG_TEXT[type];
  const { add, go } = useStore();
  const [sz, setSz] = useState<SizeId>("MEDIUM");
  const cfg = signatureConfig(menu, type, sz);
  const nut = usePizzaNutrition(cfg);
  return (
    <article className={`spread ${flip ? "flip" : ""} sp-${type === "TIBS_SUPREME" ? "tibs" : "tsom"}`}>
      <div className="sp-photos">
        <Photo k={st.main} className="sp-main" tilt={7} parallax={50}><span className="refnote">{st.mainNote}</span></Photo>
        <figure className="sp-small"><Photo k={st.a} className="sp-a" parallax={30} /><figcaption className="cap">{st.aCap}</figcaption></figure>
      </div>
      <div className="sp-copy">
        <div className="sp-glyph" aria-hidden><Mesob className="sp-mesob" /><span lang="am">{st.am}</span></div>
        <p className="sp-say"><span lang="am">{st.am}</span> {st.amSay}, “{st.amMeaning}”</p>
        <h3 className="sp-name">{s.name}</h3>
        <Reveal as="p" className="sp-title">{st.title}</Reveal>
        <Reveal as="p">{st.story[0]}</Reveal>
        <ul className="sp-ing">
          {s.toppings.map((t) => <li key={t}><Diamond size={10} />{t}</li>)}
          {s.sauces.map((x) => <li key={x}><Diamond size={10} />{x}</li>)}
        </ul>
        <Sizes type={type} sz={sz} setSz={setSz} name={s.name} />
        <SliceLine className="sp-est" n={nut.data?.perServing} loading={nut.status === "loading"} offline={nut.status === "error"} />
        <div className="row-ctas">
          <Mag onClick={(e) => add({ kind: "pizza", config: cfg }, e.currentTarget)}>Add · {money(s.pricesBySize[sz])}</Mag>
          <button className="link" onClick={() => go(SIG_ROUTE[type])}>Read its story</button>
        </div>
      </div>
    </article>
  );
}

const ROWS: { k: "kcal" | "protein_g" | "carbs_g" | "fat_g" | "fiber_g" | "sodium_mg"; label: string; unit: string; d: number }[] = [
  { k: "kcal", label: "kcal", unit: "", d: 0 }, { k: "protein_g", label: "Protein", unit: "g", d: 1 }, { k: "fiber_g", label: "Fiber", unit: "g", d: 1 },
  { k: "carbs_g", label: "Carbs", unit: "g", d: 0 }, { k: "fat_g", label: "Fat", unit: "g", d: 1 }, { k: "sodium_mg", label: "Sodium", unit: "mg", d: 0 },
];

export function SigPage({ type }: { type: SigType }) {
  const menu = useMenu();
  const s = signature(menu, type), st = SIG_TEXT[type];
  const { add, go, setDraft, setAsk } = useStore();
  const [sz, setSz] = useState<SizeId>("MEDIUM");
  const cfg = signatureConfig(menu, type, sz);
  const nut = usePizzaNutrition(cfg);
  const n = nut.data?.perServing;
  const other: SigType = type === "TIBS_SUPREME" ? "TSOM_GARDEN" : "TIBS_SUPREME";
  return (
    <div className={`sigpage sp-${type === "TIBS_SUPREME" ? "tibs" : "tsom"}`}>
      <section className="sgp-hero">
        <Photo k={st.main} className="sgp-ph dim" parallax={90} reveal={false} eager tilt={4} />
        <div className="sgp-shade" />
        <span className="refnote sgp-note">{st.mainNote}</span>
        <div className="wrap sgp-copy">
          <p className="sp-say"><span lang="am">{st.am}</span> {st.amSay}, “{st.amMeaning}”</p>
          <h1 className="h1">{s.name}</h1>
          <p className="sgp-title">{st.title}</p>
        </div>
        <span className="sgp-glyph" lang="am" aria-hidden>{st.am}</span>
      </section>
      <StitchBand palette={st.stitch} />
      <section className="wrap sgp-body">
        <div className="sgp-story">
          {st.story.map((p, i) => <Reveal as="p" key={i} className={i ? "" : "drop"}>{p}</Reveal>)}
          <Reveal className="am-note">
            <span lang="am">{st.detail.am}</span>
            <p><b>{st.detail.say}</b> · {st.detail.text}</p>
          </Reveal>
          <div className="sgp-pair">
            <figure><Photo k={st.a} parallax={30} /><figcaption className="cap">{st.aCap}</figcaption></figure>
            <figure><Photo k={st.b} parallax={50} /><figcaption className="cap">{st.bCap}</figcaption></figure>
          </div>
        </div>
        <aside className="sgp-buy">
          <h2 className="h3">On the pizza</h2>
          <ul className="sp-ing col">
            {s.toppings.map((t) => <li key={t}><Diamond size={10} />{t}</li>)}
            <li><Diamond size={10} />{s.sauces.join(", ")}{cfg.sauces[0] === "OLIVE_OIL" ? " base" : " sauce"}</li>
            <li><Diamond size={10} />{label(menu.crusts, s.crust)} crust</li>
          </ul>
          <Sizes type={type} sz={sz} setSz={setSz} name="Size" />
          {n ? (
            <>
              <dl className="nut-row" aria-busy={nut.status === "loading"}>
                {ROWS.map((r) => <div key={r.k}><dt>{r.label}</dt><dd><Count value={n[r.k]} decimals={r.d} />{r.unit}</dd></div>)}
              </dl>
              <p className="est-line">{nut.data!.servingDescription}. Estimated from USDA FoodData Central. <DietTags d={nut.data!.dietary} /></p>
            </>
          ) : nut.status === "error" ? (
            <p className="est-line">Nutrition estimates are offline right now. Ordering still works.</p>
          ) : <p className="est-line" aria-busy>Working out the nutrition…</p>}
          <Mag className="wide" onClick={(e) => add({ kind: "pizza", config: cfg }, e.currentTarget)}>Add to order · {money(s.pricesBySize[sz])}</Mag>
          <div className="row-links">
            <button className="link" onClick={() => { setDraft({ ...cfg, signatureType: null }); go("build"); }}>Change the toppings</button>
            <button className="link" onClick={() => { setDraft(cfg); setAsk(`Tell me about ${s.name}`); go("intelligence"); }}>Ask TENZA Intelligence</button>
          </div>
        </aside>
      </section>
      <section className="sgp-next">
        <button onClick={() => go(SIG_ROUTE[other])}>
          <span>The other signature</span><b>{signature(menu, other).name}</b><span lang="am">{SIG_TEXT[other].am}</span>
        </button>
      </section>
    </div>
  );
}
