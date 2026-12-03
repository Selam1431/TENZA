import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Config, DrinkSize, KNOT_PRICE, DRINK_SIZES, SIGS, backendDescription, price, describe } from "./data";

export type Item =
  | { uid: string; kind: "pizza"; config: Config; qty: number }
  | { uid: string; kind: "drink"; size: DrinkSize; flavor: string; qty: number }
  | { uid: string; kind: "knots"; qty: number };

export const itemName = (i: Item) => (i.kind === "pizza" ? (i.config.signature ? SIGS[i.config.signature].name : "Custom Pizza") : i.kind === "drink" ? i.flavor : "Garlic Knots");
export const itemDetail = (i: Item) => (i.kind === "pizza" ? describe(i.config) : i.kind === "drink" ? `${DRINK_SIZES.find((d) => d.id === i.size)!.name}` : `${i.qty} knot${i.qty > 1 ? "s" : ""} at $1.50`);
export const itemUnit = (i: Item) => (i.kind === "pizza" ? price(i.config) : i.kind === "drink" ? DRINK_SIZES.find((d) => d.id === i.size)!.price : KNOT_PRICE * i.qty);
export const itemTotal = (i: Item) => (i.kind === "knots" ? itemUnit(i) : itemUnit(i) * i.qty);

/** Backend OrderItemResponse rows: one per pizza / drink, knots as a single product. */
export function toOrderItems(items: Item[]) {
  const rows: { name: string; description: string; price: number }[] = [];
  for (const i of items) {
    if (i.kind === "pizza") for (let k = 0; k < i.qty; k++) rows.push({ name: itemName(i), description: backendDescription(i.config), price: price(i.config) });
    if (i.kind === "drink") for (let k = 0; k < i.qty; k++) { const p = DRINK_SIZES.find((d) => d.id === i.size)!.price; rows.push({ name: "Drink", description: `Drink\nSize: ${i.size}\nFlavor: ${i.flavor}\nPrice: $${p.toFixed(2)}`, price: p }); }
    if (i.kind === "knots") rows.push({ name: "Garlic Knots", description: `Garlic Knots\nQuantity: ${i.qty}\nUnit Price: $1.50\nPrice: $${(1.5 * i.qty).toFixed(2)}`, price: 1.5 * i.qty });
  }
  return rows;
}
/** The OrderRequest body the frontend will POST to /api/orders/checkout. */
export function toOrderRequest(items: Item[]) {
  return {
    pizzas: items.filter((i) => i.kind === "pizza").flatMap((i) => Array.from({ length: i.qty }, () => {
      const c = (i as Extract<Item, { kind: "pizza" }>).config;
      return { signatureType: c.signature ?? null, size: c.size, crust: c.crust, toppings: c.toppings.map((t) => ({ name: t.name, extra: t.extra })), sauces: c.sauces, sides: c.sides, stuffedCrust: c.stuffed };
    })),
    drinks: items.filter((i) => i.kind === "drink").flatMap((i) => Array.from({ length: i.qty }, () => ({ size: (i as any).size, flavor: (i as any).flavor }))),
    garlicKnots: items.filter((i) => i.kind === "knots").map((i) => ({ quantity: i.qty })),
  };
}

export interface Order { orderId: number; orderDateTime: string; items: { name: string; description: string; price: number }[]; totalPrice: number }

const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };

const tibs = SIGS.TIBS_SUPREME.config, tsom = SIGS.TSOM_GARDEN.config;
const sample = (id: number, when: string, items: Item[]): Order => { const rows = toOrderItems(items); return { orderId: id, orderDateTime: when, items: rows, totalPrice: rows.reduce((s, r) => s + r.price, 0) }; };
const SAMPLE: Order[] = [
  sample(14, "2026-11-27T19:42:08", [{ uid: "a", kind: "pizza", config: tibs, qty: 1 }, { uid: "b", kind: "knots", qty: 6 }, { uid: "c", kind: "drink", size: "MEDIUM", flavor: "Lemonade", qty: 1 }]),
  sample(9, "2026-11-14T12:15:51", [{ uid: "d", kind: "pizza", config: { ...tsom, size: "LARGE" }, qty: 1 }, { uid: "e", kind: "drink", size: "LARGE", flavor: "Sprite", qty: 2 }]),
];

export const ROUTES = ["home", "menu", "tibs-supreme", "tsom-garden", "build", "sides", "checkout", "confirmed", "orders", "intelligence", "about"];

interface Ctx {
  route: string; go: (r: string) => void;
  cart: Item[]; add: (i: Omit<Item, "uid" | "qty"> & { qty?: number }, from?: Element | null) => void; setQty: (uid: string, q: number) => void;
  cartOpen: boolean; setCartOpen: (b: boolean) => void;
  orders: Order[]; checkout: () => Order; last: Order | null;
  toast: string | null; draft: Config | null; setDraft: (c: Config | null) => void; ask: string | null; setAsk: (s: string | null) => void;
  cartRef: React.MutableRefObject<HTMLButtonElement | null>;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);
const readHash = () => { const h = location.hash.slice(1); return ROUTES.includes(h) ? h : "home"; };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState(readHash);
  const [cart, setCart] = useState<Item[]>(() => load("tenza2-cart", []));
  const [orders, setOrders] = useState<Order[]>(() => load("tenza2-orders", SAMPLE));
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [draft, setDraft] = useState<Config | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [last, setLast] = useState<Order | null>(null);
  const cartRef = useRef<HTMLButtonElement | null>(null);
  const t = useRef(0);

  useEffect(() => { const f = () => setRoute(readHash()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => save("tenza2-cart", cart), [cart]);
  useEffect(() => save("tenza2-orders", orders), [orders]);

  const go = useCallback((r: string) => { setCartOpen(false); if (readHash() === r) { scrollTo({ top: 0, behavior: "smooth" }); return; } location.hash = r; }, []);

  const fly = (from?: Element | null) => {
    const to = cartRef.current; if (!from || !to || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const d = document.createElement("div"); d.className = "fly"; document.body.appendChild(d);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 140;
    const frames = Array.from({ length: 13 }, (_, i) => { const k = i / 12; const x = (1 - k) ** 2 * x0 + 2 * (1 - k) * k * mx + k * k * x1, y = (1 - k) ** 2 * y0 + 2 * (1 - k) * k * my + k * k * y1; return { transform: `translate(${x - 9}px,${y - 9}px) scale(${1 - k * 0.5})`, opacity: k > 0.9 ? 0 : 1 }; });
    d.animate(frames, { duration: 720, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { d.remove(); to.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 360 }); };
  };

  const add: Ctx["add"] = (i, from) => {
    fly(from);
    setCart((c) => {
      const key = JSON.stringify({ ...i, qty: undefined });
      const same = c.find((x) => i.kind !== "knots" && JSON.stringify({ ...x, uid: undefined, qty: undefined }) === key);
      if (same) return c.map((x) => (x === same ? { ...x, qty: x.qty + 1 } : x));
      if (i.kind === "knots") { const k = c.find((x) => x.kind === "knots"); if (k) return c.map((x) => (x === k ? { ...x, qty: Math.min(99, x.qty + (i.qty || 1)) } : x)); }
      return [...c, { ...(i as any), uid: Math.random().toString(36).slice(2), qty: i.qty || 1 }];
    });
    const label = i.kind === "pizza" ? (i as any).config.signature ? SIGS[(i as any).config.signature as keyof typeof SIGS].name : "Your pizza" : i.kind === "drink" ? (i as any).flavor : "Garlic knots";
    setToast(`${label} is on your table`); clearTimeout(t.current); t.current = window.setTimeout(() => setToast(null), 2600);
  };
  const setQty = (uid: string, q: number) => setCart((c) => (q <= 0 ? c.filter((x) => x.uid !== uid) : c.map((x) => (x.uid === uid ? { ...x, qty: x.kind === "knots" ? Math.min(99, q) : q } : x))));
  const checkout = () => {
    const rows = toOrderItems(cart);
    const o: Order = { orderId: Math.max(14, ...orders.map((x) => x.orderId)) + 1, orderDateTime: (() => { const d = new Date(), z = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`; })(), items: rows, totalPrice: rows.reduce((s, r) => s + r.price, 0) };
    setOrders((x) => [o, ...x]); setLast(o); setCart([]); return o;
  };
  return <C.Provider value={{ route, go, cart, add, setQty, cartOpen, setCartOpen, orders, checkout, last, toast, draft, setDraft, ask, setAsk, cartRef }}>{children}</C.Provider>;
}
