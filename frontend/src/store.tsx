import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError, newIdempotencyKey } from "./api/client";
import { asApiError, useApi, type Load } from "./api/hooks";
import type { OrderQuote, OrderRequest, PizzaConfig, PlacedOrder } from "./api/types";
import { label, pizzaName, sanitizePizza, useMenu } from "./menu";

export type Item =
  | { uid: string; kind: "pizza"; config: PizzaConfig; qty: number }
  | { uid: string; kind: "drink"; size: string; flavor: string; qty: number }
  | { uid: string; kind: "knots"; qty: number }
  | { uid: string; kind: "coffee"; qty: number };
export type NewItem = Omit<Extract<Item, { kind: "pizza" }>, "uid" | "qty"> | Omit<Extract<Item, { kind: "drink" }>, "uid" | "qty">
  | { kind: "knots" } | { kind: "coffee" };

export const MAX_KNOTS = 99;

/**
 * The OrderRequest sent to /api/orders/calculate and /checkout. The backend prices it; the frontend never totals prices itself.
 * Lines are expanded in a fixed order (pizzas, drinks, knots, coffee) so the response can be mapped back to cart items.
 */
export function toOrderRequest(items: Item[]): OrderRequest {
  const req: OrderRequest = { pizzas: [], drinks: [], garlicKnots: [], coffees: [] };
  for (const i of items) {
    if (i.kind === "pizza") for (let k = 0; k < i.qty; k++) req.pizzas.push(i.config);
    if (i.kind === "drink") for (let k = 0; k < i.qty; k++) req.drinks.push({ size: i.size, flavor: i.flavor });
    if (i.kind === "knots") req.garlicKnots.push({ quantity: i.qty });
    if (i.kind === "coffee") req.coffees.push({ cups: i.qty });
  }
  return req;
}

/** Backend line totals per cart item, using the order toOrderRequest() produced. */
export function lineTotals(items: Item[], quote: OrderQuote | undefined): Record<string, number> {
  if (!quote) return {};
  const order: ["pizza" | "drink" | "knots" | "coffee", (i: Item) => number][] = [
    ["pizza", (i) => i.qty], ["drink", (i) => i.qty], ["knots", () => 1], ["coffee", () => 1],
  ];
  const out: Record<string, number> = {};
  let idx = 0;
  for (const [kind, rows] of order) {
    for (const i of items.filter((x) => x.kind === kind)) {
      const n = rows(i);
      out[i.uid] = quote.items.slice(idx, idx + n).reduce((s, r) => s + r.price, 0);
      idx += n;
    }
  }
  if (idx !== quote.items.length) return {};
  return out;
}

const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const uid = () => Math.random().toString(36).slice(2, 10);

export const ROUTES = ["home", "menu", "tibs-supreme", "tsom-garden", "build", "sides", "checkout", "confirmed", "intelligence", "about"];
const readHash = () => { const h = location.hash.slice(1); return ROUTES.includes(h) ? h : "home"; };

type CheckoutState = { status: "idle" } | { status: "submitting" } | { status: "error"; error: ApiError };

interface Ctx {
  route: string; go: (r: string) => void;
  cart: Item[]; add: (i: NewItem, from?: Element | null, qty?: number) => void; setQty: (uid: string, q: number) => void; clearCart: () => void;
  cartCount: number; quote: Load<OrderQuote> & { reload: () => void }; lines: Record<string, number>;
  cartOpen: boolean; setCartOpen: (b: boolean) => void;
  checkout: () => Promise<PlacedOrder | null>; checkoutState: CheckoutState; last: PlacedOrder | null;
  toast: string | null; draft: PizzaConfig | null; setDraft: (c: PizzaConfig | null) => void; ask: string | null; setAsk: (s: string | null) => void;
  itemName: (i: Item) => string; itemDetail: (i: Item) => string;
  cartRef: React.MutableRefObject<HTMLButtonElement | null>;
}
const C = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(C);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const menu = useMenu();
  const [route, setRoute] = useState(readHash);
  const [cart, setCart] = useState<Item[]>(() =>
    load<Item[]>("tenza-cart", []).flatMap((i): Item[] => {
      if (i.kind !== "pizza") return [i];
      const c = sanitizePizza(menu, i.config);
      return c ? [{ ...i, config: c }] : [];
    }));
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [draft, setDraft] = useState<PizzaConfig | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  // The order just placed in this tab (with its private receipt token), kept for this browser tab only.
  const [last, setLast] = useState<PlacedOrder | null>(() => { try { const v = sessionStorage.getItem("tenza-last-order"); return v ? JSON.parse(v) : null; } catch { return null; } });
  const [checkoutState, setCheckoutState] = useState<CheckoutState>({ status: "idle" });
  const cartRef = useRef<HTMLButtonElement | null>(null);
  const toastTimer = useRef(0);
  // One idempotency key per version of the cart: retries of the same cart reuse it, any change gets a new one.
  const attempt = useRef<{ fingerprint: string; key: string } | null>(load("tenza-checkout-attempt", null));
  const inFlight = useRef(false);

  useEffect(() => { const f = () => setRoute(readHash()); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => save("tenza-cart", cart), [cart]);

  const request = useMemo(() => toOrderRequest(cart), [cart]);
  const requestKey = cart.length ? JSON.stringify(request) : null;
  const quote = useApi((signal) => api.calculate(request, signal), requestKey, 150);
  const lines = useMemo(() => (cart.length ? lineTotals(cart, quote.data) : {}), [cart, quote.data]);

  const go = useCallback((r: string) => { setCartOpen(false); if (readHash() === r) { scrollTo({ top: 0, behavior: "smooth" }); return; } location.hash = r; }, []);

  const fly = (from?: Element | null) => {
    const to = cartRef.current; if (!from || !to || matchMedia("(prefers-reduced-motion: reduce)").matches || !Element.prototype.animate) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const d = document.createElement("div"); d.className = "fly"; document.body.appendChild(d);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 140;
    const frames = Array.from({ length: 13 }, (_, i) => { const k = i / 12; const x = (1 - k) ** 2 * x0 + 2 * (1 - k) * k * mx + k * k * x1, y = (1 - k) ** 2 * y0 + 2 * (1 - k) * k * my + k * k * y1; return { transform: `translate(${x - 9}px,${y - 9}px) scale(${1 - k * 0.5})`, opacity: k > 0.9 ? 0 : 1 }; });
    d.animate(frames, { duration: 720, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { d.remove(); to.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 360 }); };
  };

  const itemName = useCallback((i: Item) => (i.kind === "pizza" ? pizzaName(menu, i.config) : i.kind === "drink" ? label(menu.drinkFlavors, i.flavor) : i.kind === "knots" ? menu.garlicKnots.name : menu.coffee.name), [menu]);
  const itemDetail = useCallback((i: Item) => {
    if (i.kind === "pizza") {
      const s = menu.sizes.find((x) => x.name === i.config.size)!;
      const extras = i.config.toppings.length ? ` · ${i.config.toppings.length} topping${i.config.toppings.length > 1 ? "s" : ""}` : "";
      return `${s.displayName} ${s.inches}″ · ${label(menu.crusts, i.config.crust)}${extras}`;
    }
    if (i.kind === "drink") return label(menu.drinkSizes, i.size);
    if (i.kind === "knots") return `${i.qty} knot${i.qty > 1 ? "s" : ""}`;
    return `${i.qty} cup${i.qty > 1 ? "s" : ""}, jebena pour`;
  }, [menu]);

  const add: Ctx["add"] = (i, from, qty = 1) => {
    fly(from);
    setCart((c) => {
      if (i.kind === "knots" || i.kind === "coffee") {
        const max = i.kind === "knots" ? MAX_KNOTS : menu.coffee.maxCups;
        const k = c.find((x) => x.kind === i.kind);
        if (k) return c.map((x) => (x === k ? { ...x, qty: Math.min(max, x.qty + qty) } : x));
        return [...c, { kind: i.kind, uid: uid(), qty: Math.min(max, qty) } as Item];
      }
      const key = JSON.stringify(i);
      const same = c.find((x) => { const { uid: _u, qty: _q, ...rest } = x; return JSON.stringify(rest) === key; });
      if (same) return c.map((x) => (x === same ? { ...x, qty: x.qty + qty } : x));
      return [...c, { ...i, uid: uid(), qty } as Item];
    });
    const name = i.kind === "pizza" ? pizzaName(menu, i.config) : i.kind === "drink" ? label(menu.drinkFlavors, i.flavor) : i.kind === "knots" ? "Garlic knots" : "Ethiopian coffee";
    setToast(`${name} is on your table`);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  };
  const setQty = (id: string, q: number) => setCart((c) => (q <= 0 ? c.filter((x) => x.uid !== id) : c.map((x) => {
    if (x.uid !== id) return x;
    const max = x.kind === "knots" ? MAX_KNOTS : x.kind === "coffee" ? menu.coffee.maxCups : 50;
    return { ...x, qty: Math.min(max, q) };
  })));
  const clearCart = () => setCart([]);

  const checkout = async () => {
    if (inFlight.current || !cart.length) return null;
    inFlight.current = true;
    setCheckoutState({ status: "submitting" });
    const fingerprint = JSON.stringify(request);
    if (!attempt.current || attempt.current.fingerprint !== fingerprint) attempt.current = { fingerprint, key: newIdempotencyKey() };
    save("tenza-checkout-attempt", attempt.current);
    try {
      const placed = await api.checkout(request, attempt.current.key);
      attempt.current = null;
      save("tenza-checkout-attempt", null);
      setLast(placed);
      try { sessionStorage.setItem("tenza-last-order", JSON.stringify(placed)); } catch { /* storage unavailable */ }
      setCart([]);
      setCheckoutState({ status: "idle" });
      return placed;
    } catch (e) {
      const err = asApiError(e);
      // A 4xx means the order was refused and nothing was saved, so the next try may use a fresh key.
      if (err.status >= 400 && err.status < 500) { attempt.current = null; save("tenza-checkout-attempt", null); }
      setCheckoutState({ status: "error", error: err });
      return null;
    } finally {
      inFlight.current = false;
    }
  };

  const cartCount = cart.reduce((s, i) => s + (i.kind === "knots" || i.kind === "coffee" ? 1 : i.qty), 0);

  return (
    <C.Provider value={{ route, go, cart, add, setQty, clearCart, cartCount, quote, lines, cartOpen, setCartOpen, checkout, checkoutState, last, toast, draft, setDraft, ask, setAsk, itemName, itemDetail, cartRef }}>
      {children}
    </C.Provider>
  );
}
