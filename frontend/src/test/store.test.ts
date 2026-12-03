import { describe, expect, it } from "vitest";
import { lineTotals, toOrderRequest, type Item } from "../store";
import { isUnchangedSignature, sanitizePizza, signatureConfig } from "../menu";
import { MENU } from "./helpers";

const tsom = signatureConfig(MENU, "TSOM_GARDEN");
const cart: Item[] = [
  { uid: "c", kind: "coffee", qty: 3 },
  { uid: "p", kind: "pizza", config: tsom, qty: 2 },
  { uid: "d", kind: "drink", size: "LARGE", flavor: "SPRITE", qty: 1 },
  { uid: "k", kind: "knots", qty: 6 },
];

describe("order request", () => {
  it("expands quantities the way the backend expects", () => {
    const r = toOrderRequest(cart);
    expect(r.pizzas).toHaveLength(2);
    expect(r.drinks).toEqual([{ size: "LARGE", flavor: "SPRITE" }]);
    expect(r.garlicKnots).toEqual([{ quantity: 6 }]);
    expect(r.coffees).toEqual([{ cups: 3 }]);
  });

  it("maps backend line prices back to cart items", () => {
    const quote = { subtotal: 0, taxRate: 0.103, taxAmount: 0, totalPrice: 0,
      items: [16.5, 16.5, 3, 9, 10.5].map((price, i) => ({ name: String(i), description: "", price })) };
    expect(lineTotals(cart, quote)).toEqual({ p: 33, d: 3, k: 9, c: 10.5 });
  });

  it("refuses to guess when the backend returns a different number of lines", () => {
    const quote = { subtotal: 0, taxRate: 0, taxAmount: 0, totalPrice: 0, items: [{ name: "x", description: "", price: 1 }] };
    expect(lineTotals(cart, quote)).toEqual({});
  });
});

describe("menu helpers", () => {
  it("builds signature recipes from the menu, with sauce enum names", () => {
    expect(tsom.sauces).toEqual(["OLIVE_OIL"]);
    expect(tsom.toppings.map((t) => t.name)).toEqual(expect.arrayContaining(["Seasoned Tofu", "Lentils", "Chickpeas", "Cherry Tomatoes"]));
    expect(signatureConfig(MENU, "TIBS_SUPREME").sauces).toEqual(["MARINARA"]);
    expect(isUnchangedSignature(MENU, tsom)).toBe(true);
    expect(isUnchangedSignature(MENU, { ...tsom, crust: "THIN" })).toBe(false);
  });

  it("drops items that left the menu from a saved cart", () => {
    const old = { ...tsom, toppings: [...tsom.toppings, { name: "Truffle", extra: false }], sauces: ["OLIVE_OIL", "GHOST"] };
    const clean = sanitizePizza(MENU, old)!;
    expect(clean.toppings.some((t) => t.name === "Truffle")).toBe(false);
    expect(clean.sauces).toEqual(["OLIVE_OIL"]);
    expect(sanitizePizza(MENU, { ...tsom, size: "XXL" as never })).toBeNull();
  });
});
