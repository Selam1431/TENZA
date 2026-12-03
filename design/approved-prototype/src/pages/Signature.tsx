import React, { useState } from "react";
import { Photo } from "../atmos";
import { Mag, Reveal, Words, Mesob, Diamond, StitchBand, Count } from "../motion";
import { useStore } from "../store";
import { SIGS, SIZES, SigType, SizeId, money, price, perSlice, PhotoKey } from "../data";

const STORY: Record<SigType, { title: string; story: string[]; main: PhotoKey; a: PhotoKey; aCap: string; b: PhotoKey; bCap: string; mainNote: string; detail: { am: string; say: string; text: string } }> = {
  TIBS_SUPREME: {
    title: "For the nights worth celebrating.",
    story: [
      "Tibs is what an Ethiopian kitchen cooks when there is something to celebrate: beef seared fast in a very hot pan with onion, peppers, rosemary and chili, eaten straight from the plate with friends.",
      "We bake the same flavours onto our regular crust, over marinara and mozzarella, and finish it with a dusting of berbere, the red spice blend at the heart of Ethiopian cooking.",
    ],
    main: "I", mainNote: "Reference photo. Our Tibs Supreme is shot for the menu soon.",
    a: "Q", aCap: "Chili, garlic and rosemary: the tibs pan's pantry.",
    b: "L", bCap: "Berbere: chili ground with fenugreek, ginger and Ethiopian cardamom. Reference photo.",
    detail: { am: "የጥብስ ቅጠል", say: "ye-tibs k'itel", text: "In Amharic, rosemary is often called 'the leaf for tibs'. It goes on fresh, so it chars a little in the oven." },
  },
  TSOM_GARDEN: {
    title: "For fasting days, and every other day.",
    story: [
      "On fasting days (Wednesdays, Fridays and the long seasons before Fasika and Genna) Orthodox Ethiopian tables go without meat, dairy and eggs, and the vegetables take over.",
      "Tsom Garden keeps that rule. No cheese, no meat: mushrooms, spinach, onions, bell peppers, tomatoes and basil over cold-pressed olive oil.",
    ],
    main: "K", mainNote: "Reference photo. Tsom Garden itself is made without cheese.",
    a: "M", aCap: "Even on a fasting day, the table ends with buna, poured from a clay jebena.",
    b: "N", bCap: "Fresh basil goes on after the bake.",
    detail: { am: "ጾመኛ", say: "tsomegna", text: "Someone keeping the fast is a tsomegna. Every tsomegna can order anything on this pizza as it comes." },
  },
};

export function SigSpread({ type, flip = false }: { type: SigType; flip?: boolean }) {
  const s = SIGS[type], st = STORY[type];
  const { add, go } = useStore();
  const [sz, setSz] = useState<SizeId>("MEDIUM");
  const cfg = { ...s.config, size: sz };
  const ps = perSlice(cfg);
  return (
    <article className={`spread ${flip ? "flip" : ""} sp-${type === "TIBS_SUPREME" ? "tibs" : "tsom"}`}>
      <div className="sp-photos">
        <Photo k={st.main} className={`sp-main ${st.main === "I" ? "warm" : ""}`} tilt={7} parallax={50}><span className="refnote">{st.mainNote}</span></Photo>
        <figure className="sp-small"><Photo k={st.a} className="sp-a" parallax={30} /><figcaption className="cap">{st.aCap}</figcaption></figure>
      </div>
      <div className="sp-copy">
        <div className="sp-glyph" aria-hidden><Mesob className="sp-mesob" /><span lang="am">{s.am}</span></div>
        <p className="sp-say"><span lang="am">{s.am}</span> {s.amSay}, “{s.amMeaning}”</p>
        <h3 className="sp-name">{s.name}</h3>
        <Reveal as="p" className="sp-title">{st.title}</Reveal>
        <Reveal as="p">{st.story[0]}</Reveal>
        <ul className="sp-ing">{s.config.toppings.map((t) => <li key={t.name}><Diamond size={10} />{t.name}</li>)}{s.config.sauces.map((x) => <li key={x}><Diamond size={10} />{x === "OLIVE_OIL" ? "Olive oil" : "Marinara"}</li>)}</ul>
        <div className="sizes" role="radiogroup" aria-label={`${s.name} size`}>
          {SIZES.map((z) => <button key={z.id} role="radio" aria-checked={sz === z.id} className={sz === z.id ? "on" : ""} onClick={() => setSz(z.id)}>{z.name} {z.inches}″<b>{money(price({ ...s.config, size: z.id }))}</b></button>)}
        </div>
        <p className="sp-est">About <Count value={ps.kcal} /> kcal and <Count value={ps.protein} /> g protein a slice <span className="est">estimate</span></p>
        <div className="row-ctas">
          <Mag onClick={(e) => add({ kind: "pizza", config: cfg }, e.currentTarget)}>Add · {money(price(cfg))}</Mag>
          <button className="link" onClick={() => go(type === "TIBS_SUPREME" ? "tibs-supreme" : "tsom-garden")}>Read its story</button>
        </div>
      </div>
    </article>
  );
}

export function SigPage({ type }: { type: SigType }) {
  const s = SIGS[type], st = STORY[type];
  const { add, go, setDraft, setAsk } = useStore();
  const [sz, setSz] = useState<SizeId>("MEDIUM");
  const cfg = { ...s.config, size: sz };
  const ps = perSlice(cfg);
  const other: SigType = type === "TIBS_SUPREME" ? "TSOM_GARDEN" : "TIBS_SUPREME";
  return (
    <div className={`sigpage sp-${type === "TIBS_SUPREME" ? "tibs" : "tsom"}`}>
      <section className="sgp-hero">
        <Photo k={st.main} className={`sgp-ph ${st.main === "I" ? "warm" : ""}`} parallax={90} reveal={false} eager tilt={4}><span className="refnote">{st.mainNote}</span></Photo>
        <div className="sgp-shade" />
        <div className="wrap sgp-copy">
          <p className="sp-say"><span lang="am">{s.am}</span> {s.amSay}, “{s.amMeaning}”</p>
          <h1 className="h1">{s.name}</h1>
          <p className="sgp-title">{st.title}</p>
        </div>
        <span className="sgp-glyph" lang="am" aria-hidden>{s.am}</span>
      </section>
      <StitchBand palette={type === "TIBS_SUPREME" ? ["#c9a24a", "#8d2a24", "#c8642b"] : ["#c9a24a", "#4f5b32", "#c8642b"]} />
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
          <ul className="sp-ing col">{s.config.toppings.map((t) => <li key={t.name}><Diamond size={10} />{t.name}</li>)}<li><Diamond size={10} />{s.config.sauces[0] === "OLIVE_OIL" ? "Olive oil base" : "Marinara sauce"}</li></ul>
          <div className="sizes" role="radiogroup" aria-label="Size">
            {SIZES.map((z) => <button key={z.id} role="radio" aria-checked={sz === z.id} className={sz === z.id ? "on" : ""} onClick={() => setSz(z.id)}>{z.name} {z.inches}″<b>{money(price({ ...s.config, size: z.id }))}</b></button>)}
          </div>
          <dl className="nut-row">
            <div><dt>kcal</dt><dd><Count value={ps.kcal} /></dd></div>
            <div><dt>Protein</dt><dd><Count value={ps.protein} />g</dd></div>
            <div><dt>Carbs</dt><dd><Count value={ps.carbs} />g</dd></div>
            <div><dt>Fat</dt><dd><Count value={ps.fat} />g</dd></div>
          </dl>
          <p className="est-line">Per slice, estimated from mock ingredient data.</p>
          <Mag className="wide" onClick={(e) => add({ kind: "pizza", config: cfg }, e.currentTarget)}>Add to order · {money(price(cfg))}</Mag>
          <div className="row-links">
            <button className="link" onClick={() => { setDraft(cfg); go("build"); }}>Change the toppings</button>
            <button className="link" onClick={() => { setDraft(cfg); setAsk("Tell me about this pizza"); go("intelligence"); }}>Ask TENZA Intelligence</button>
          </div>
        </aside>
      </section>
      <section className="sgp-next">
        <button onClick={() => go(other === "TIBS_SUPREME" ? "tibs-supreme" : "tsom-garden")}>
          <span>The other signature</span><b>{SIGS[other].name}</b><span lang="am">{SIGS[other].am}</span>
        </button>
      </section>
    </div>
  );
}
