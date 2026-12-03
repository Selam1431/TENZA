import { useState } from "react";
import { Photo, Rain, Glass, Leaves } from "../atmos";
import { Mag, Reveal, Words, StitchBand, Diamond } from "../motion";
import { useStore } from "../store";
import { money, useMenu } from "../menu";
import { COFFEE_STORY, PHOTOS } from "../content";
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
        <p className="hero-sub">Pizza from the oven, two Ethiopian signatures, and a table by the window.</p>
        <div className="row-ctas">
          <Mag onClick={() => go("menu")}>See the menu</Mag>
          <Mag variant="ghost" onClick={() => go("build")}>Build your own</Mag>
        </div>
      </div>
      <a className="credit hero-credit" href={`https://unsplash.com/photos/${PHOTOS.A.id}`} target="_blank" rel="noreferrer">Photo · {PHOTOS.A.by} / Unsplash</a>
    </section>
  );
}

function Inside() {
  return (
    <section className="inside">
      <div className="wrap inside-grid">
        <div className="inside-copy">
          <p className="kicker">Inside</p>
          <Words as="h2" className="h2" text="Shaped by hand, every time." />
          <Reveal as="p" className="lede">The dough is stretched by hand, so no two pizzas come out quite the same shape. The edge blisters in the heat and the middle stays soft.</Reveal>
          <Photo k="H" className="inside-hands" tilt={6} pos="center 40%" />
        </div>
        <Photo k="DOUGH" className="inside-fire" parallax={80} tilt={8} pos="center 45%" />
      </div>
      <div className="wrap inside-strip">
        <Photo k="D" className="strip-a" parallax={40} pos="center 35%" />
        <Reveal as="blockquote" className="pull">Life isn't always perfectly round. Neither is handmade pizza. That's what makes both beautiful.</Reveal>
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
        <Reveal as="p" className="lede">The rest of the menu is yours to build. These two come from the food we grew up with: one for celebrating, one for fasting days.</Reveal>
      </div>
      <SigSpread type="TIBS_SUPREME" />
      <SigSpread type="TSOM_GARDEN" flip />
      <StitchBand palette={["#c9a24a", "#4f5b32", "#c8642b"]} />
    </section>
  );
}

function BuildTease() {
  const { go } = useStore();
  const menu = useMenu();
  const smallest = [...menu.sizes].sort((a, b) => a.basePrice - b.basePrice)[0];
  const toppingCount = menu.toppingsBySize[smallest.name]?.length ?? 0;
  return (
    <section className="btease">
      <div className="wrap btease-grid">
        <Photo k="N" className="btease-ph round" tilt={12} />
        <div>
          <p className="kicker">Build your own</p>
          <Words as="h2" className="h2" text="Or make it exactly how you like it." />
          <Reveal as="p" className="lede">{menu.crusts.length} crusts, {menu.sauces.length} sauces, {toppingCount} toppings. Vegetables cost nothing; meat, cheese and plant proteins are priced by size, and so is going extra.</Reveal>
          <p className="from">From {money(smallest.basePrice)} for a {smallest.displayName.toLowerCase()} {smallest.inches}″</p>
          <Mag onClick={() => go("build")}>Start building</Mag>
        </div>
      </div>
    </section>
  );
}

function OnTheSide() {
  const { add, go } = useStore();
  const menu = useMenu();
  const prices = menu.drinkSizes.map((d) => d.price);
  return (
    <section className="side-s">
      <div className="wrap">
        <Words as="h2" className="h2" text="Something on the side." />
        <div className="side-grid">
          <article>
            <Photo k="KNOTS" className="side-ph" parallax={30}><span className="refnote">Reference photo</span></Photo>
            <h3 className="h3">Garlic knots</h3>
            <p>Baked to order and brushed with garlic butter. {money(menu.garlicKnots.unitPrice)} each; most tables get six.</p>
            <Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "knots" }, e.currentTarget, 6)}>Add six · {money(menu.garlicKnots.unitPrice * 6)}</Mag>
          </article>
          <article>
            <Photo k="P" className="side-ph" parallax={30} pos="center 70%" />
            <h3 className="h3">Something cold</h3>
            <p>{menu.drinkFlavors.map((f) => f.displayName).join(", ")}. {menu.drinkSizes.map((d) => d.displayName).join(", ")}, {money(Math.min(...prices))} to {money(Math.max(...prices))}.</p>
            <Mag variant="ghost" strength={0.2} onClick={() => go("sides")}>Choose a drink</Mag>
          </article>
        </div>
      </div>
    </section>
  );
}

export function CoffeeCard({ compact = false }: { compact?: boolean }) {
  const { add } = useStore();
  const menu = useMenu();
  const [cups, setCups] = useState(2);
  const max = menu.coffee.maxCups;
  return (
    <div className={`coffee-buy ${compact ? "compact" : ""}`}>
      <div className="qty big" aria-label="How many cups">
        <button onClick={() => setCups(Math.max(1, cups - 1))} aria-label="One cup fewer">−</button>
        <output aria-live="polite">{cups}</output>
        <button onClick={() => setCups(Math.min(max, cups + 1))} aria-label="One cup more">+</button>
      </div>
      <Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "coffee" }, e.currentTarget, cups)}>
        Add {cups} cup{cups > 1 ? "s" : ""} · {money(menu.coffee.unitPrice * cups)}
      </Mag>
    </div>
  );
}

function Coffee() {
  const menu = useMenu();
  return (
    <section className="coffee">
      <div className="wrap coffee-grid">
        <Photo k="M" className="coffee-ph" parallax={50} tilt={6} />
        <div className="coffee-copy">
          <p className="kicker kicker-eth"><Diamond size={14} /> <span lang="am">ቡና</span> buna</p>
          <Words as="h2" className="h2" text="Ethiopian coffee, poured from the jebena." />
          {COFFEE_STORY.map((p, i) => <Reveal as="p" key={i} className={i ? "" : "lede"}>{p}</Reveal>)}
          <p className="from">{money(menu.coffee.unitPrice)} a cup</p>
          <CoffeeCard />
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
        <Reveal as="p" className="lede">Not sure what to order? TENZA Intelligence works out what's in every pizza from USDA data and can suggest one for how you want to eat tonight.</Reveal>
        <div className="asks">
          {["Which pizza has the most protein?", "Can you build me a high-fiber vegan pizza?", "What is berbere?"].map((q) => (
            <button key={q} className="ask" onClick={() => { setAsk(q); go("intelligence"); }}>{q}</button>
          ))}
        </div>
      </div>
      <a className="credit window-credit" href={`https://unsplash.com/photos/${PHOTOS.C.id}`} target="_blank" rel="noreferrer">Photo · {PHOTOS.C.by} / Unsplash</a>
    </section>
  );
}

function Evening() {
  return (
    <section className="evening">
      <div className="wrap evening-grid">
        <Photo k="E" className="ev-a" parallax={40} />
        <div className="ev-copy">
          <Words as="h2" className="h2" text="Lanterns on, rain outside." />
          <Reveal as="p" className="lede">Take a table by the window, or order ahead and carry it home under your coat.</Reveal>
          <p className="muted small">TENZA is a student project. Hours and locations aren't real yet.</p>
        </div>
        <Photo k="R" className="ev-b" parallax={60} />
      </div>
    </section>
  );
}

export default function Home() {
  return (<><Hero /><Inside /><Signatures /><BuildTease /><OnTheSide /><Coffee /><Window /><Evening /></>);
}
