import React, { useEffect, useState } from "react";
import { Photo } from "../atmos";
import { Mag, Reveal, Words, Diamond, Wordmark } from "../motion";
import { Item, Order, itemDetail, itemName, itemTotal, toOrderItems, toOrderRequest, useStore } from "../store";
import { DRINK_SIZES, DrinkSize, FLAVORS, KNOT_PRICE, PHOTOS, SIGS, SIZES, money, price } from "../data";

/* ---------- Menu ---------- */
export function Menu() {
  const { go, add } = useStore();
  return (
    <div className="page">
      <header className="wrap page-head">
        <Words as="h1" className="h1" text="Tonight's menu" />
        <p className="lede">Two signatures, a pizza you build yourself, and the things that go beside it.</p>
      </header>
      <div className="wrap menu-sigs">
        {(["TIBS_SUPREME", "TSOM_GARDEN"] as const).map((t) => {
          const s = SIGS[t];
          return (
            <Reveal key={t} as="article" className={`msig sp-${t === "TIBS_SUPREME" ? "tibs" : "tsom"}`}>
              <button className="msig-ph" onClick={() => go(t === "TIBS_SUPREME" ? "tibs-supreme" : "tsom-garden")} data-cursor="Open">
                <Photo k={t === "TIBS_SUPREME" ? "I" : "K"} className={t === "TIBS_SUPREME" ? "warm" : ""} tilt={8}><span className="refnote">Reference photo</span></Photo>
              </button>
              <div>
                <p className="sp-say"><span lang="am">{s.am}</span> {s.amSay}</p>
                <h2 className="h2">{s.name}</h2>
                <p>{s.config.toppings.map((x) => x.name).join(", ")}, {s.config.sauces[0] === "OLIVE_OIL" ? "olive oil" : "marinara"}.</p>
                <table className="ptable"><tbody>{SIZES.map((z) => <tr key={z.id}><th>{z.name} {z.inches}″</th><td>{money(price({ ...s.config, size: z.id }))}</td></tr>)}</tbody></table>
                <div className="row-ctas">
                  <Mag onClick={(e) => add({ kind: "pizza", config: s.config }, e.currentTarget)}>Add a medium</Mag>
                  <button className="link" onClick={() => go(t === "TIBS_SUPREME" ? "tibs-supreme" : "tsom-garden")}>Its story</button>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
      <section className="wrap byo">
        <div><h2 className="h2">Build your own</h2><p>Personal 8″ $8.50 · Medium 12″ $12.00 · Large 16″ $16.50. Vegetables are free; meat and cheese are priced by size.</p></div>
        <Mag onClick={() => go("build")}>Open the builder</Mag>
      </section>
      <SidesBlock />
    </div>
  );
}

function SidesBlock() {
  const { add } = useStore();
  const [n, setN] = useState(6);
  const [ds, setDs] = useState<DrinkSize>("MEDIUM");
  const [fl, setFl] = useState("Lemonade");
  return (
    <section className="wrap sides-block">
      <article className="sb">
        <Photo k="O" parallax={30}><span className="refnote">Reference photo</span></Photo>
        <div>
          <h2 className="h3">Garlic knots</h2>
          <p>Brushed with garlic butter, {money(KNOT_PRICE)} each.</p>
          <div className="qty big" aria-label="How many knots">
            <button onClick={() => setN(Math.max(1, n - 1))} aria-label="One fewer">−</button><output aria-live="polite">{n}</output><button onClick={() => setN(Math.min(99, n + 1))} aria-label="One more">+</button>
          </div>
          <Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "knots", qty: n }, e.currentTarget)}>Add {n} · {money(n * KNOT_PRICE)}</Mag>
        </div>
      </article>
      <article className="sb">
        <Photo k="P" parallax={30} pos="center 65%" />
        <div>
          <h2 className="h3">Drinks</h2>
          <div className="seg small" role="radiogroup" aria-label="Drink size">{DRINK_SIZES.map((d) => <button key={d.id} role="radio" aria-checked={ds === d.id} className={ds === d.id ? "on" : ""} onClick={() => setDs(d.id)}>{d.name} {money(d.price)}</button>)}</div>
          <div className="chips">{FLAVORS.map((f) => <button key={f} className={`chip ${fl === f ? "on" : ""}`} aria-pressed={fl === f} onClick={() => setFl(f)}>{f}</button>)}</div>
          <Mag variant="ghost" strength={0.2} onClick={(e) => add({ kind: "drink", size: ds, flavor: fl }, e.currentTarget)}>Add {fl.toLowerCase()} · {money(DRINK_SIZES.find((d) => d.id === ds)!.price)}</Mag>
        </div>
      </article>
    </section>
  );
}

export function Sides() {
  return (<div className="page"><header className="wrap page-head"><Words as="h1" className="h1" text="Knots and drinks" /><p className="lede">The things that make it a proper evening.</p></header><SidesBlock /></div>);
}

/* ---------- Cart ---------- */
function Line({ i }: { i: Item }) {
  const { setQty } = useStore();
  const step = i.kind === "knots" ? 1 : 1;
  return (
    <li className="line">
      <div className="line-t"><b>{itemName(i)}</b><span>{itemDetail(i)}</span></div>
      <div className="qty" aria-label={`Quantity of ${itemName(i)}`}>
        <button onClick={() => setQty(i.uid, i.qty - step)} aria-label="One fewer">−</button><output>{i.qty}</output><button onClick={() => setQty(i.uid, i.qty + step)} aria-label="One more">+</button>
      </div>
      <em>{money(itemTotal(i))}</em>
    </li>
  );
}
const total = (c: Item[]) => c.reduce((s, i) => s + itemTotal(i), 0);

function Empty() {
  const { go } = useStore();
  return (<div className="empty"><p className="h3">Your table is empty.</p><p>Start with a signature, or build your own.</p><div className="row-ctas"><Mag onClick={() => go("menu")}>See the menu</Mag><Mag variant="ghost" onClick={() => go("build")}>Build your own</Mag></div></div>);
}

export function CartDrawer() {
  const { cartOpen, setCartOpen, cart, go } = useStore();
  useEffect(() => { if (!cartOpen) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [cartOpen]);
  const onlyExtras = cart.length > 0 && !cart.some((i) => i.kind === "pizza");
  return (
    <div className={`drawer-wrap ${cartOpen ? "open" : ""}`} aria-hidden={!cartOpen}>
      <div className="scrim" onClick={() => setCartOpen(false)} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Your order">
        <header><h2 className="h3">Your order</h2><button className="link" onClick={() => setCartOpen(false)}>Close</button></header>
        <div className="drawer-b">
          {cartOpen && (cart.length ? (
            <>
              <ul className="lines">{cart.map((i) => <Line key={i.uid} i={i} />)}</ul>
              {!cart.some((i) => i.kind !== "pizza") && <button className="upsell" onClick={() => go("sides")}>Add garlic knots or a drink</button>}
              {onlyExtras && <p className="hint">No pizza yet. That's allowed; knots and a drink make a fine order.</p>}
              <div className="sum"><p className="tot"><span>Total</span><em>{money(total(cart))}</em></p><p className="muted">No tax or fees in this prototype, matching the backend's totals.</p></div>
              <Mag className="wide" onClick={() => go("checkout")}>Check out · {money(total(cart))}</Mag>
            </>
          ) : <Empty />)}
        </div>
      </aside>
    </div>
  );
}

/* ---------- Checkout ---------- */
export function Checkout() {
  const { cart, checkout, go } = useStore();
  const [show, setShow] = useState(false);
  if (!cart.length) return <div className="page wrap narrow"><header className="page-head"><h1 className="h1">Checkout</h1></header><Empty /></div>;
  const rows = toOrderItems(cart);
  return (
    <div className="page wrap checkout">
      <header className="page-head"><Words as="h1" className="h1" text="Almost at the table." /><p className="est-line">Prototype checkout. Nothing is charged and no order is sent.</p></header>
      <div className="co-grid">
        <section>
          <h2 className="h3">Your order</h2>
          <ul className="lines">{cart.map((i) => <Line key={i.uid} i={i} />)}</ul>
          <button className="link" onClick={() => setShow(!show)} aria-expanded={show}>{show ? "Hide" : "Show"} the request this sends to the API</button>
          {show && (
            <div className="api">
              <p><code>POST /api/orders/checkout</code></p>
              <pre>{JSON.stringify(toOrderRequest(cart), null, 2)}</pre>
            </div>
          )}
        </section>
        <aside className="co-sum paper">
          <h2 className="h3">Receipt preview</h2>
          <ul className="co-items">{rows.map((r, k) => <li key={k}><span>{r.name}</span><em>{money(r.price)}</em></li>)}</ul>
          <p className="tot"><span>Total</span><em>{money(rows.reduce((s, r) => s + r.price, 0))}</em></p>
          <Mag className="wide" onClick={() => { checkout(); go("confirmed"); }}>Place order</Mag>
        </aside>
      </div>
    </div>
  );
}

/* ---------- Receipt in ReceiptService's own format ---------- */
export function receiptText(o: Order) {
  const L = "================================", D = "--------------------------------";
  const date = o.orderDateTime.replace("T", " ").slice(0, 19);
  return [L, "           T E N Z A            ", "          PIZZA HOUSE           ", L, `Order ID: ${o.orderId}`, `Date: ${date}`, D,
    ...o.items.flatMap((i) => [i.description, D]), `TOTAL: $${o.totalPrice.toFixed(2)}`, L, "     Thank you for choosing     ", "             TENZA!             ", L].join("\n");
}
export function Receipt({ o }: { o: Order }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="receipt">
      <pre>{receiptText(o)}</pre>
      <button className="link" onClick={() => navigator.clipboard?.writeText(receiptText(o)).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Receipt copied" : "Copy receipt"}</button>
      <p className="receipt-note">Same layout as <code>GET /api/receipts/{o.orderId}</code>. In the app, a download button will call <code>/download</code>.</p>
    </div>
  );
}

export function Confirmed() {
  const { last, orders, go } = useStore();
  const o = last || orders[0];
  if (!o) return null;
  return (
    <div className="page confirm">
      <Photo k="E" className="cf-ph" parallax={50} reveal={false} credit={false} />
      <div className="wrap cf-grid">
        <div className="cf-copy">
          <Words as="h1" className="h1" text="It's in the oven." />
          <p className="lede">Order {o.orderId} is placed. Ninety seconds in the fire, a minute to rest, and it's yours.</p>
          <div className="row-ctas"><Mag variant="ghost" onClick={() => go("orders")}>Order history</Mag><Mag variant="ghost" onClick={() => go("home")}>Back to the start</Mag></div>
        </div>
        <Receipt o={o} />
      </div>
    </div>
  );
}

export function Orders() {
  const { orders, add } = useStore();
  const [open, setOpen] = useState<number | null>(orders[0]?.orderId ?? null);
  const o = orders.find((x) => x.orderId === open);
  return (
    <div className="page wrap">
      <header className="page-head"><Words as="h1" className="h1" text="Order history" /><p className="lede">Two sample orders are here to start. Ones you place in this preview appear on top.</p></header>
      <div className="orders">
        <ol className="olist">
          {orders.map((x) => (
            <li key={x.orderId} className={open === x.orderId ? "on" : ""}>
              <button onClick={() => setOpen(x.orderId)}>
                <b>Order {x.orderId}</b>
                <span>{new Date(x.orderDateTime).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
                <span>{x.items.map((i) => i.name).join(", ")}</span>
                <em>{money(x.totalPrice)}</em>
              </button>
            </li>
          ))}
        </ol>
        <div className="o-receipt">{o ? <Receipt o={o} /> : <p className="muted">Choose an order to see its receipt.</p>}</div>
      </div>
      <p className="muted small">Reordering will rebuild the cart from the order's items once the frontend is connected to <code>GET /api/orders/{"{id}"}</code>.</p>
    </div>
  );
}

/* ---------- About ---------- */
export function About() {
  const { go } = useStore();
  const map: [string, string][] = [
    ["Menu, sizes and prices", "GET /api/pizzas/signature · /sizes · /crusts · /sauces · /sides · /toppings?size="],
    ["Drinks and garlic knots", "GET /api/drinks/sizes · /drinks/flavors · /garlic-knots"],
    ["Live price in the cart", "POST /api/orders/calculate"],
    ["Place order", "POST /api/orders/checkout"],
    ["Order history", "GET /api/orders · /api/orders/{id}"],
    ["Receipt", "GET /api/receipts/{id} · /{id}/download"],
    ["TENZA Intelligence", "Planned Python nutrition service"],
  ];
  return (
    <div className="page about">
      <header className="wrap page-head">
        <Words as="h1" className="h1" text="A warm room on a rainy street." />
      </header>
      <section className="wrap about-grid">
        <Reveal className="about-t">
          <p>TENZA is a neighbourhood pizza place: a wood oven, a long counter, windows that fog up when it rains. Most of the menu is yours to build. Two pizzas come from an Ethiopian kitchen: Tibs Supreme for celebrating, Tsom Garden for fasting days.</p>
          <p>TENZA Intelligence sits on the menu too. It estimates what's in every combination and helps you choose for how you eat.</p>
          <Mag variant="ghost" onClick={() => go("intelligence")}>Try TENZA Intelligence</Mag>
        </Reveal>
        <Photo k="D" className="about-ph" parallax={50} tilt={5} pos="center 30%" />
      </section>
      <section className="wrap about-api">
        <h2 className="h3">How this preview maps to the backend</h2>
        <table className="map"><tbody>{map.map(([a, b]) => <tr key={a}><th scope="row">{a}</th><td><code>{b}</code></td></tr>)}</tbody></table>
        <p className="muted">Prices, sizes, crusts, sauces, sides, toppings and receipts follow the Spring Boot code. Stuffed crust, sauces and sides don't change the price there, so they don't here either.</p>
      </section>
      <section className="wrap credits">
        <h2 className="h3">Photography</h2>
        <p className="muted">All photos are from Unsplash under the Unsplash License. Photos marked “reference” stand in until TENZA's own pizzas are photographed.</p>
        <ul>{Object.values(PHOTOS).map((p) => <li key={p.id}><a href={`https://unsplash.com/photos/${p.id}`} target="_blank" rel="noreferrer">{p.alt}</a> · {p.by}</li>)}</ul>
      </section>
    </div>
  );
}
