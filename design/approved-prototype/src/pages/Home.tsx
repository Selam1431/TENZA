import React from "react";
import { Photo, Rain, Glass, Leaves } from "../atmos";
import { Mag, Reveal, Words, StitchBand, Diamond } from "../motion";
import { useStore } from "../store";
import { SIGS, SIZES, money, price, KNOT_PRICE } from "../data";
import { SigSpread } from "./Signature";

function Hero() {
  const { go } = useStore();
  return (
    <section className="hero">
      <Photo k="A" className="hero-ph" parallax={60} reveal={false} eager credit={false} />
      <Rain density={0.16} />
      <div className="hero-shade" />
      <div className="hero-copy wrap">
        <h1 className="hero-h">Come in<br />from the rain.</h1>
        <p className="hero-sub">Wood-fired pizza, two Ethiopian signatures, and a table by the window.</p>
        <div className="row-ctas">
          <Mag onClick={() => go("menu")}>See the menu</Mag>
          <Mag variant="ghost" onClick={() => go("build")}>Build your own</Mag>
        </div>
      </div>
      <p className="hero-hours">Open every evening, 4 – 11 pm</p>
      <a className="credit hero-credit" href="https://unsplash.com/photos/TfRcoMs_f2Y" target="_blank" rel="noreferrer">Photo · Matthee / Unsplash</a>
    </section>
  );
}

function Inside() {
  return (
    <section className="inside">
      <div className="wrap inside-grid">
        <div className="inside-copy">
          <p className="kicker">Inside</p>
          <Words as="h2" className="h2" text="The oven has been going since four." />
          <Reveal as="p" className="lede">Oak burns down to a stone floor hot enough to bake a pizza in ninety seconds. We turn each one by hand, so the edge blisters and the middle stays soft.</Reveal>
          <Photo k="H" className="inside-hands" tilt={6} pos="center 40%" />
        </div>
        <Photo k="F" className="inside-fire" parallax={80} tilt={8} />
      </div>
      <div className="wrap inside-strip">
        <Photo k="D" className="strip-a" parallax={40} pos="center 35%" />
        <Reveal as="p" className="pull">Warm bread, a fogged window, someone laughing at the next table. That is the whole idea.</Reveal>
        <Photo k="G" className="strip-b" parallax={30} />
      </div>
    </section>
  );
}

function Signatures() {
  return (
    <section className="sigs" id="signatures">
      <StitchBand palette={["#c9a24a", "#8d2a24", "#c8642b"]} />
      <div className="wrap sigs-head">
        <p className="kicker kicker-eth"><Diamond size={14} /> The signature collection</p>
        <Words as="h2" className="h2" text="Two pizzas from an Ethiopian kitchen." />
        <Reveal as="p" className="lede">The rest of the menu is yours to build. These two we built from the food we grew up with: one for celebrating, one for fasting days.</Reveal>
      </div>
      <SigSpread type="TIBS_SUPREME" />
      <SigSpread type="TSOM_GARDEN" flip />
      <StitchBand palette={["#c9a24a", "#4f5b32", "#c8642b"]} />
    </section>
  );
}

function BuildTease() {
  const { go } = useStore();
  return (
    <section className="btease">
      <div className="wrap btease-grid">
        <Photo k="N" className="btease-ph round" tilt={12} />
        <div>
          <p className="kicker">Build your own</p>
          <Words as="h2" className="h2" text="Or make it exactly how you like it." />
          <Reveal as="p" className="lede">Four crusts, six sauces, twenty-four toppings. Vegetables cost nothing; meat and cheese are priced by size, and so is going extra.</Reveal>
          <p className="from">From {money(SIZES[0].price)} for a personal 8″</p>
          <Mag onClick={() => go("build")}>Start building</Mag>
        </div>
      </div>
    </section>
  );
}

function OnTheSide() {
  const { add, go } = useStore();
  return (
    <section className="side-s">
      <div className="wrap">
        <Words as="h2" className="h2" text="Something on the side." />
        <div className="side-grid">
          <article>
            <Photo k="O" className="side-ph" parallax={30}><span className="refnote">Reference photo</span></Photo>
            <h3 className="h3">Garlic knots</h3>
            <p>Baked to order, brushed with garlic butter. {money(KNOT_PRICE)} each; most tables get six.</p>
            <Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "knots", qty: 6 }, e.currentTarget)}>Add six · {money(KNOT_PRICE * 6)}</Mag>
          </article>
          <article>
            <Photo k="P" className="side-ph" parallax={30} pos="center 70%" />
            <h3 className="h3">Something cold</h3>
            <p>Coke, Diet Coke, Sprite, Fanta, lemonade or water. Small, medium or large, $2.00 to $3.00.</p>
            <Mag variant="ghost" strength={0.2} onClick={() => go("sides")}>Choose a drink</Mag>
          </article>
        </div>
      </div>
    </section>
  );
}

function Window() {
  const { go, setAsk } = useStore();
  return (
    <section className="window">
      <Photo k="C" className="window-ph" parallax={70} reveal={false} credit={false} />
      <Glass />
      <Rain density={0.08} />
      <Leaves n={7} />
      <div className="wrap window-copy">
        <Words as="h2" className="h2 big" text="Stay for one more slice." />
        <Reveal as="p" className="lede">Not sure what to order? TENZA Intelligence knows what's in every pizza and can suggest one for how you eat tonight.</Reveal>
        <div className="asks">
          {["Which pizza has the most protein?", "I'm fasting today. What can I eat?", "What is berbere?"].map((q) => (
            <button key={q} className="ask" onClick={() => { setAsk(q); go("intelligence"); }}>{q}</button>
          ))}
        </div>
      </div>
      <a className="credit window-credit" href="https://unsplash.com/photos/eYfusaPyqV0" target="_blank" rel="noreferrer">Photo · Sam Melchor / Unsplash</a>
    </section>
  );
}

function Evening() {
  return (
    <section className="evening">
      <div className="wrap evening-grid">
        <Photo k="E" className="ev-a" parallax={40} />
        <div className="ev-copy">
          <Words as="h2" className="h2" text="Lanterns on by five." />
          <Reveal as="p" className="lede">We open every evening at four. Take a table, or order ahead and pick it up on your way home.</Reveal>
          <dl className="hours">
            <div><dt>Every day</dt><dd>4 – 11 pm</dd></div>
            <div><dt>Kitchen closes</dt><dd>10:30 pm</dd></div>
          </dl>
        </div>
        <Photo k="R" className="ev-b" parallax={60} />
      </div>
    </section>
  );
}

export default function Home() {
  return (<><Hero /><Inside /><Signatures /><BuildTease /><OnTheSide /><Window /><Evening /></>);
}
export { price };
