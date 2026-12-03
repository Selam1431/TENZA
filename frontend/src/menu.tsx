import React, { createContext, useContext } from "react";
import { api } from "./api/client";
import { useApi } from "./api/hooks";
import type { MenuResponse, PizzaConfig, SigType, SizeId, ToppingOption } from "./api/types";

/** The live menu from Spring Boot. Pages only render once it has loaded. */
const MenuCtx = createContext<MenuResponse | null>(null);

export function useMenu(): MenuResponse {
  const m = useContext(MenuCtx);
  if (!m) throw new Error("useMenu must be used inside a loaded MenuProvider");
  return m;
}

export function MenuProvider({ children, fallback }: { children: React.ReactNode; fallback: (state: { error?: string; retry: () => void }) => React.ReactNode }) {
  const q = useApi((signal) => api.menu(signal), "menu");
  if (q.data) return <MenuCtx.Provider value={q.data}>{children}</MenuCtx.Provider>;
  return <>{fallback({ error: q.status === "error" ? q.error.message : undefined, retry: q.reload })}</>;
}

/** Lets tests and stories provide a menu directly. */
export const StaticMenu = ({ menu, children }: { menu: MenuResponse; children: React.ReactNode }) => <MenuCtx.Provider value={menu}>{children}</MenuCtx.Provider>;

export const money = (n: number | undefined | null) => (n == null || Number.isNaN(n) ? "—" : `$${n.toFixed(2)}`);

const enumOf = (options: { name: string; displayName: string }[], display: string) =>
  options.find((o) => o.displayName.toLowerCase() === display.toLowerCase() || o.name === display)?.name ?? display;

export function signature(menu: MenuResponse, type: SigType) {
  const s = menu.signatures.find((x) => x.type === type);
  if (!s) throw new Error(`Signature ${type} is missing from the menu`);
  return s;
}

/** The signature's recipe as a PizzaRequest, at the chosen size. */
export function signatureConfig(menu: MenuResponse, type: SigType, size: SizeId = "MEDIUM"): PizzaConfig {
  const s = signature(menu, type);
  return {
    signatureType: type, size, crust: s.crust,
    toppings: s.toppings.map((name) => ({ name, extra: false })),
    sauces: s.sauces.map((x) => enumOf(menu.sauces, x)),
    sides: [], stuffedCrust: false,
  };
}

/** True when the config is a signature exactly as it comes (any size). Custom changes make it a custom pizza. */
export function isUnchangedSignature(menu: MenuResponse, c: PizzaConfig) {
  if (!c.signatureType) return false;
  const base = signatureConfig(menu, c.signatureType, c.size);
  const key = (p: PizzaConfig) => JSON.stringify([p.crust, p.toppings.map((t) => `${t.name}${t.extra ? "+" : ""}`).sort(), [...p.sauces].sort(), [...p.sides].sort(), p.stuffedCrust]);
  return key(base) === key(c);
}

export const sizeOf = (menu: MenuResponse, id: SizeId) => menu.sizes.find((s) => s.name === id)!;
export const label = (options: { name: string; displayName: string }[], id: string) => options.find((o) => o.name === id)?.displayName ?? id;
export const toppingsFor = (menu: MenuResponse, size: SizeId): ToppingOption[] => menu.toppingsBySize[size] ?? [];

export function pizzaName(menu: MenuResponse, c: PizzaConfig) {
  // Matches the backend: any pizza ordered with a signatureType is named after that signature on the receipt.
  return c.signatureType ? signature(menu, c.signatureType).name : "Custom Pizza";
}

export function describePizza(menu: MenuResponse, c: PizzaConfig) {
  const s = sizeOf(menu, c.size);
  const parts = [`${s.displayName} ${s.inches}″`, `${label(menu.crusts, c.crust)} crust${c.stuffedCrust ? ", stuffed" : ""}`];
  if (c.sauces.length) parts.push(c.sauces.map((x) => label(menu.sauces, x)).join(", "));
  if (c.toppings.length) parts.push(c.toppings.map((t) => t.name + (t.extra ? " (extra)" : "")).join(", "));
  if (c.sides.length) parts.push(c.sides.map((x) => label(menu.sides, x)).join(", "));
  return parts.join(" · ");
}

/** Drop anything the current menu no longer offers (e.g. an old cart in localStorage). */
export function sanitizePizza(menu: MenuResponse, c: PizzaConfig): PizzaConfig | null {
  if (!menu.sizes.some((s) => s.name === c.size) || !menu.crusts.some((x) => x.name === c.crust)) return null;
  const tops = new Set(toppingsFor(menu, c.size).map((t) => t.name));
  return {
    ...c,
    toppings: c.toppings.filter((t) => tops.has(t.name)),
    sauces: c.sauces.filter((x) => menu.sauces.some((o) => o.name === x)),
    sides: c.sides.filter((x) => menu.sides.some((o) => o.name === x)),
  };
}
