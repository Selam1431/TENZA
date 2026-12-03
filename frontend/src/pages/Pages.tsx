import { useEffect, useState } from "react";
import { Photo } from "../atmos";
import { Mag, Reveal, Words } from "../motion";
import { type Item, useStore, MAX_KNOTS } from "../store";
import { api } from "../api/client";
import { useApi } from "../api/hooks";
import type { PlacedOrder, SigType } from "../api/types";
import { money, signature, signatureConfig, useMenu } from "../menu";
import { PHOTOS, SIG_ROUTE, SIG_TEXT } from "../content";
import { Loading, Problem } from "../shared";
import { CoffeeCard } from "./Home";

/* ---------- Menu ---------- */
export function Menu() {
  const { go, add } = useStore();
  const menu = useMenu();
  const sorted = [...menu.sizes].sort((a, b) => a.inches - b.inches);
  return (
    <div className="page">
      <header className="wrap page-head">
        <Words as="h1" className="h1" text="Tonight's menu" />
        <p className="lede">Two signatures, a pizza you build yourself, and the things that go beside it.</p>
      </header>
      <div className="wrap menu-sigs">
        {(["TIBS_SUPREME", "TSOM_GARDEN"] as SigType[]).map((t) => {
          const s = signature(menu, t), st = SIG_TEXT[t];
          return (
            <Reveal key={t} as="article" className={`msig sp-${t === "TIBS_SUPREME" ? "tibs" : "tsom"}`}>
              <button className="msig-ph" onClick={() => go(SIG_ROUTE[t])} data-cursor="Open" aria-label={`${s.name}: read its story`}>
                <Photo k={st.main} tilt={8}><span className="refnote">{st.mainNote}</span></Photo>
              </button>
              <div>
                <p className="sp-say"><span lang="am">{st.am}</span> {st.amSay}</p>
                <h2 className="h2">{s.name}</h2>
                <p>{s.toppings.join(", ")}, {s.sauces.join(", ").toLowerCase()}.</p>
                <table className="ptable"><tbody>{sorted.map((z) => <tr key={z.name}><th>{z.displayName} {z.inches}″</th><td>{money(s.pricesBySize[z.name])}</td></tr>)}</tbody></table>
                <div className="row-ctas">
                  <Mag onClick={(e) => add({ kind: "pizza", config: signatureConfig(menu, t, "MEDIUM") }, e.currentTarget)}>Add a medium</Mag>
                  <button className="link" onClick={() => go(SIG_ROUTE[t])}>Its story</button>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
      <section className="wrap byo">
        <div><h2 className="h2">Build your own</h2><p>{sorted.map((z) => `${z.displayName} ${z.inches}″ ${money(z.basePrice)}`).join(" · ")}. Vegetables are free; meat, cheese and plant proteins are priced by size.</p></div>
        <Mag onClick={() => go("build")}>Open the builder</Mag>
      </section>
      <SidesBlock />
    </div>
  );
}

function SidesBlock() {
  const { add } = useStore();
  const menu = useMenu();
  const [n, setN] = useState(6);
  const [ds, setDs] = useState(menu.drinkSizes[Math.min(1, menu.drinkSizes.length - 1)].name);
  const [fl, setFl] = useState(menu.drinkFlavors[0].name);
  const drink = menu.drinkSizes.find((d) => d.name === ds)!;
  const flavor = menu.drinkFlavors.find((f) => f.name === fl)!;
  return (
    <section className="wrap sides-block">
      <article className="sb">
        <Photo k="KNOTS" parallax={30}><span className="refnote">Reference photo</span></Photo>
        <div>
          <h2 className="h3">Garlic knots</h2>
          <p>Brushed with garlic butter, {money(menu.garlicKnots.unitPrice)} each.</p>
          <div className="qty big" aria-label="How many knots">
            <button onClick={() => setN(Math.max(1, n - 1))} aria-label="One fewer">−</button><output aria-live="polite">{n}</output><button onClick={() => setN(Math.min(MAX_KNOTS, n + 1))} aria-label="One more">+</button>
          </div>
          <Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "knots" }, e.currentTarget, n)}>Add {n} · {money(n * menu.garlicKnots.unitPrice)}</Mag>
        </div>
      </article>
      <article className="sb">
        <Photo k="P" parallax={30} pos="center 65%" />
        <div>
          <h2 className="h3">Drinks</h2>
          <div className="seg small" role="radiogroup" aria-label="Drink size">{menu.drinkSizes.map((d) => <button key={d.name} role="radio" aria-checked={ds === d.name} className={ds === d.name ? "on" : ""} onClick={() => setDs(d.name)}>{d.displayName} {money(d.price)}</button>)}</div>
          <div className="chips">{menu.drinkFlavors.map((f) => <button key={f.name} className={`chip ${fl === f.name ? "on" : ""}`} aria-pressed={fl === f.name} onClick={() => setFl(f.name)}>{f.displayName}</button>)}</div>
          <Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "drink", size: ds, flavor: fl }, e.currentTarget)}>Add {flavor.displayName.toLowerCase()} · {money(drink.price)}</Mag>
        </div>
      </article>
      <article className="sb">
        <Photo k="M" parallax={30} />
        <div>
          <h2 className="h3">{menu.coffee.name}</h2>
          <p>{menu.coffee.description} {money(menu.coffee.unitPrice)} a cup.</p>
          <CoffeeCard compact />
        </div>
      </article>
    </section>
  );
}

export function Sides() {
  return (<div className="page"><header className="wrap page-head"><Words as="h1" className="h1" text="Knots, drinks and coffee" /><p className="lede">The things that make it a proper evening.</p></header><SidesBlock /></div>);
}

/* ---------- Cart ---------- */
function Line({ i }: { i: Item }) {
  const { setQty, lines, itemName, itemDetail } = useStore();
  return (
    <li className="line">
      <div className="line-t"><b>{itemName(i)}</b><span>{itemDetail(i)}</span></div>
      <div className="qty" aria-label={`Quantity of ${itemName(i)}`}>
        <button onClick={() => setQty(i.uid, i.qty - 1)} aria-label={`One fewer ${itemName(i)}`}>−</button><output>{i.qty}</output><button onClick={() => setQty(i.uid, i.qty + 1)} aria-label={`One more ${itemName(i)}`}>+</button>
      </div>
      <em>{lines[i.uid] != null ? money(lines[i.uid]) : "…"}</em>
    </li>
  );
}

/** Subtotal, sales tax and total exactly as the backend calculated them. */
export function Totals({ compact = false }: { compact?: boolean }) {
  const { quote } = useStore();
  const menu = useMenu();
  if (quote.status === "error" && !quote.data) return <Problem title="We couldn't price your order." retry={quote.reload}>{quote.error.message}</Problem>;
  const d = quote.data;
  const pct = `${(menu.tax.rate * 100).toFixed(2).replace(/\.?0+$/, "")}%`;
  return (
    <div className={`sum ${compact ? "compact" : ""}`} aria-busy={quote.status === "loading"} aria-live="polite">
      <p className="subrow"><span>Subtotal</span><em>{money(d?.subtotal)}</em></p>
      <p className="subrow"><span>Sales tax ({pct}, {menu.tax.jurisdiction})</span><em>{money(d?.taxAmount)}</em></p>
      <p className="tot"><span>Total</span><em>{money(d?.totalPrice)}</em></p>
      {quote.status === "error" && <p className="warn small">Prices may be out of date: {quote.error.message}</p>}
    </div>
  );
}

function Empty() {
  const { go } = useStore();
  return (<div className="empty"><p className="h3">Your table is empty.</p><p>Start with a signature, or build your own.</p><div className="row-ctas"><Mag onClick={() => go("menu")}>See the menu</Mag><Mag variant="ghost" onClick={() => go("build")}>Build your own</Mag></div></div>);
}

export function CartDrawer() {
  const { cartOpen, setCartOpen, cart, go, quote } = useStore();
  useEffect(() => { if (!cartOpen) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [cartOpen]);
  return (
    <div className={`drawer-wrap ${cartOpen ? "open" : ""}`} aria-hidden={!cartOpen} inert={!cartOpen || undefined}>
      <div className="scrim" onClick={() => setCartOpen(false)} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Your order">
        <header><h2 className="h3">Your order</h2><button className="link" onClick={() => setCartOpen(false)}>Close</button></header>
        <div className="drawer-b">
          {cartOpen && (cart.length ? (
            <>
              <ul className="lines">{cart.map((i) => <Line key={i.uid} i={i} />)}</ul>
              {!cart.some((i) => i.kind !== "pizza") && <button className="upsell" onClick={() => go("sides")}>Add garlic knots, a drink or coffee</button>}
              <Totals />
              <Mag className="wide" disabled={!quote.data} onClick={() => go("checkout")}>Check out · {money(quote.data?.totalPrice)}</Mag>
            </>
          ) : <Empty />)}
        </div>
      </aside>
    </div>
  );
}

/* ---------- Checkout ---------- */
export function Checkout() {
  const { cart, checkout, checkoutState, go, quote } = useStore();
  if (!cart.length) return <div className="page wrap narrow"><header className="page-head"><h1 className="h1">Checkout</h1></header><Empty /></div>;
  const submitting = checkoutState.status === "submitting";
  const place = async () => { const o = await checkout(); if (o) go("confirmed"); };
  return (
    <div className="page wrap checkout">
      <header className="page-head"><Words as="h1" className="h1" text="Almost at the table." /><p className="est-line">Placing an order saves it and prints a receipt. There's no payment step in this version.</p></header>
      <div className="co-grid">
        <section>
          <h2 className="h3">Your order</h2>
          <ul className="lines">{cart.map((i) => <Line key={i.uid} i={i} />)}</ul>
        </section>
        <aside className="co-sum paper">
          <h2 className="h3">Receipt preview</h2>
          {quote.data ? <ul className="co-items">{quote.data.items.map((r, k) => <li key={k}><span>{r.name}</span><em>{money(r.price)}</em></li>)}</ul> : quote.status !== "error" && <Loading>Pricing your order</Loading>}
          <Totals compact />
          {checkoutState.status === "error" && (
            <p className="warn" role="alert">
              {checkoutState.error.unavailable
                ? "We couldn't confirm the order. Trying again is safe: it won't be placed twice."
                : checkoutState.error.message}
            </p>
          )}
          <Mag className="wide" disabled={submitting || !quote.data} aria-busy={submitting} onClick={place}>{submitting ? "Placing your order…" : `Place order · ${money(quote.data?.totalPrice)}`}</Mag>
        </aside>
      </div>
    </div>
  );
}

/* ---------- Receipts and orders ---------- */
export function Receipt({ id }: { id: number }) {
  const q = useApi((signal) => api.receipt(id, signal), String(id));
  const [copied, setCopied] = useState(false);
  if (q.status === "error") return <Problem title="The receipt didn't load." retry={q.reload}>{q.error.message}</Problem>;
  if (!q.data) return <Loading>Printing the receipt</Loading>;
  return (
    <div className="receipt">
      <pre aria-label={`Receipt for order ${id}`}>{q.data}</pre>
      <div className="row-links">
        <a className="link" href={api.receiptDownloadUrl(id)} download={`TENZA-Order-${id}.txt`}>Download receipt</a>
        <button className="link" onClick={() => navigator.clipboard?.writeText(q.data!).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Receipt copied" : "Copy receipt"}</button>
      </div>
    </div>
  );
}

export function Confirmed() {
  const { last, go } = useStore();
  if (!last) return <div className="page wrap narrow"><header className="page-head"><h1 className="h1">No new order</h1><p className="lede">Your past orders and their receipts are in your order history.</p></header><Mag onClick={() => go("orders")}>Order history</Mag></div>;
  return (
    <div className="page confirm">
      <Photo k="E" className="cf-ph" parallax={50} reveal={false} credit={false} />
      <div className="wrap cf-grid">
        <div className="cf-copy">
          <Words as="h1" className="h1" text="It's in the oven." />
          <p className="lede">Order {last.orderId} is placed: {money(last.totalPrice)} including {money(last.taxAmount)} sales tax.</p>
          <div className="row-ctas"><Mag variant="ghost" onClick={() => go("orders")}>Order history</Mag><Mag variant="ghost" onClick={() => go("home")}>Back to the start</Mag></div>
        </div>
        <Receipt id={last.orderId} />
      </div>
    </div>
  );
}

export function Orders() {
  const q = useApi((signal) => api.orders(signal), "orders");
  const [open, setOpen] = useState<number | null>(null);
  const orders: PlacedOrder[] = q.data ? [...q.data].sort((a, b) => b.orderId - a.orderId) : [];
  const shown = open ?? orders[0]?.orderId ?? null;
  return (
    <div className="page wrap">
      <header className="page-head"><Words as="h1" className="h1" text="Order history" /><p className="lede">Every order placed at TENZA, newest first, with its receipt.</p></header>
      {q.status === "error" ? <Problem title="Order history didn't load." retry={q.reload}>{q.error.message}</Problem>
        : !q.data ? <Loading>Finding your orders</Loading>
        : !orders.length ? <div className="empty"><p className="h3">No orders yet.</p><p>Orders you place show up here with their receipts.</p></div>
        : (
          <div className="orders">
            <ol className="olist">
              {orders.map((x) => (
                <li key={x.orderId} className={shown === x.orderId ? "on" : ""}>
                  <button onClick={() => setOpen(x.orderId)} aria-pressed={shown === x.orderId}>
                    <b>Order {x.orderId}</b>
                    <span>{new Date(x.orderDateTime).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
                    <span>{x.items.map((i) => i.name).join(", ")}</span>
                    <em>{money(x.totalPrice)}</em>
                  </button>
                </li>
              ))}
            </ol>
            <div className="o-receipt">{shown != null && <Receipt id={shown} />}</div>
          </div>
        )}
    </div>
  );
}

/* ---------- About ---------- */
export function About() {
  const { go } = useStore();
  const map: [string, string][] = [
    ["Menu, sizes, prices and tax rate", "GET /api/menu"],
    ["Price of a pizza while you build it", "POST /api/pizzas/quote"],
    ["Subtotal, tax and total in the cart", "POST /api/orders/calculate"],
    ["Place order (with an Idempotency-Key)", "POST /api/orders/checkout"],
    ["Order history", "GET /api/orders"],
    ["Receipt", "GET /api/receipts/{id} · /{id}/download"],
    ["Nutrition, recommendations and questions", "POST /api/ai/nutrition · /recommendations · /chat"],
  ];
  return (
    <div className="page about">
      <header className="wrap page-head">
        <Words as="h1" className="h1" text="A warm room on a rainy street." />
      </header>
      <section className="wrap about-grid">
        <Reveal className="about-t">
          <p>TENZA is a neighbourhood pizza place in the making: an oven, a long counter, windows that fog up when it rains. Most of the menu is yours to build. Two pizzas come from an Ethiopian kitchen: Tibs Supreme for celebrating, Tsom Garden for fasting days. And there's always coffee from the jebena.</p>
          <p>It's also a student project by Selamawit Gebnanaw, so the room, the hours and the reviews don't exist yet. The menu, prices, orders and receipts are real and come from TENZA's Spring Boot backend.</p>
          <p>TENZA Intelligence works out the nutrition of any pizza from USDA FoodData Central and suggests pizzas for your goals. It only ever suggests things that are on the menu.</p>
          <Mag variant="ghost" onClick={() => go("intelligence")}>Try TENZA Intelligence</Mag>
        </Reveal>
        <Photo k="D" className="about-ph" parallax={50} tilt={5} pos="center 30%" />
      </section>
      <section className="wrap about-api">
        <h2 className="h3">How this site uses the backend</h2>
        <table className="map"><tbody>{map.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td><code>{b}</code></td></tr>)}</tbody></table>
        <p className="muted">The browser never adds up prices itself. It shows what Spring Boot calculates, including sales tax.</p>
      </section>
      <section className="wrap credits">
        <h2 className="h3">Photography</h2>
        <p className="muted">All photos are from Unsplash under the Unsplash License. Photos marked “reference” are other kitchens' food, standing in until TENZA's own pizzas are photographed.</p>
        <ul>{Object.values(PHOTOS).map((p) => <li key={p.id}><a href={`https://unsplash.com/photos/${p.id}`} target="_blank" rel="noreferrer">{p.alt}</a> · {p.by}</li>)}</ul>
      </section>
    </div>
  );
}
