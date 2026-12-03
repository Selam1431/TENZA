// Menu data mirrors the TENZA Spring Boot backend (PizzaService, MenuService,
// SignaturePizza, Topping.Category). Nutrition values are illustrative estimates.

export type SizeId = "PERSONAL" | "MEDIUM" | "LARGE";
export type CrustId = "THIN" | "REGULAR" | "THICK" | "CAULIFLOWER";
export type SauceId = "MARINARA" | "ALFREDO" | "PESTO" | "BBQ" | "BUFFALO" | "OLIVE_OIL";
export type SideId = "RED_PEPPER" | "PARMESAN";
export type Category = "MEAT" | "CHEESE" | "REGULAR";
export type SigType = "TIBS_SUPREME" | "TSOM_GARDEN";
export type DrinkSize = "SMALL" | "MEDIUM" | "LARGE";

export interface Macro { kcal: number; protein: number; carbs: number; fat: number; fiber: number }
const m = (kcal: number, protein: number, carbs: number, fat: number, fiber: number): Macro => ({ kcal, protein, carbs, fat, fiber });

export const SIZES: { id: SizeId; name: string; inches: number; price: number; factor: number; slices: number }[] = [
  { id: "PERSONAL", name: "Personal", inches: 8, price: 8.5, factor: 0.44, slices: 4 },
  { id: "MEDIUM", name: "Medium", inches: 12, price: 12.0, factor: 1, slices: 8 },
  { id: "LARGE", name: "Large", inches: 16, price: 16.5, factor: 1.78, slices: 10 },
];
export const sizeIdx = (s: SizeId) => SIZES.findIndex((x) => x.id === s);
export const size = (s: SizeId) => SIZES[sizeIdx(s)];

export const CRUSTS: { id: CrustId; name: string; note: string; m: Macro }[] = [
  { id: "THIN", name: "Thin", note: "Crisp, cracker-edged", m: m(560, 18, 108, 6, 4) },
  { id: "REGULAR", name: "Regular", note: "Our everyday, blistered in the wood oven", m: m(820, 26, 160, 8, 6) },
  { id: "THICK", name: "Thick", note: "Soft, deep, for the hungry", m: m(1080, 34, 210, 12, 8) },
  { id: "CAULIFLOWER", name: "Cauliflower", note: "Lighter, with a nutty edge", m: m(480, 22, 46, 22, 8) },
];

export const SAUCES: { id: SauceId; name: string; m: Macro }[] = [
  { id: "MARINARA", name: "Marinara", m: m(90, 3, 18, 1, 4) },
  { id: "ALFREDO", name: "Alfredo", m: m(320, 8, 8, 29, 0) },
  { id: "PESTO", name: "Pesto", m: m(380, 6, 4, 38, 1) },
  { id: "BBQ", name: "BBQ", m: m(200, 1, 48, 1, 1) },
  { id: "BUFFALO", name: "Buffalo", m: m(110, 1, 2, 11, 0) },
  { id: "OLIVE_OIL", name: "Olive Oil", m: m(240, 0, 0, 27, 0) },
];
export const SIDES: { id: SideId; name: string }[] = [
  { id: "RED_PEPPER", name: "Red Pepper" },
  { id: "PARMESAN", name: "Parmesan" },
];

/** Topping.Category prices from the backend: [regular, extra surcharge] per size. */
export const CAT_PRICE: Record<Category, { reg: number[]; extra: number[] }> = {
  MEAT: { reg: [1.0, 2.0, 3.0], extra: [0.5, 1.0, 1.5] },
  CHEESE: { reg: [0.75, 1.5, 2.25], extra: [0.3, 0.6, 0.9] },
  REGULAR: { reg: [0, 0, 0], extra: [0, 0, 0] },
};

export const TOPPINGS: { name: string; cat: Category; m: Macro; plant: boolean }[] = [
  { name: "Pepperoni", cat: "MEAT", m: m(440, 20, 2, 38, 0), plant: false },
  { name: "Sausage", cat: "MEAT", m: m(420, 22, 4, 34, 0), plant: false },
  { name: "Ham", cat: "MEAT", m: m(220, 28, 4, 10, 0), plant: false },
  { name: "Bacon", cat: "MEAT", m: m(460, 26, 2, 38, 0), plant: false },
  { name: "Chicken", cat: "MEAT", m: m(300, 46, 1, 12, 0), plant: false },
  { name: "Meatball", cat: "MEAT", m: m(400, 26, 12, 26, 1), plant: false },
  { name: "Seasoned Beef", cat: "MEAT", m: m(380, 34, 2, 26, 0), plant: false },
  { name: "Mozzarella", cat: "CHEESE", m: m(720, 52, 8, 54, 0), plant: false },
  { name: "Parmesan", cat: "CHEESE", m: m(220, 20, 2, 14, 0), plant: false },
  { name: "Ricotta", cat: "CHEESE", m: m(340, 22, 12, 24, 0), plant: false },
  { name: "Goat Cheese", cat: "CHEESE", m: m(300, 18, 1, 24, 0), plant: false },
  { name: "Feta", cat: "CHEESE", m: m(260, 14, 4, 21, 0), plant: false },
  { name: "Onions", cat: "REGULAR", m: m(40, 1, 9, 0, 2), plant: true },
  { name: "Mushrooms", cat: "REGULAR", m: m(25, 3, 3, 0, 1), plant: true },
  { name: "Bell Peppers", cat: "REGULAR", m: m(30, 1, 7, 0, 2), plant: true },
  { name: "Olives", cat: "REGULAR", m: m(120, 1, 3, 12, 2), plant: true },
  { name: "Tomatoes", cat: "REGULAR", m: m(25, 1, 5, 0, 2), plant: true },
  { name: "Spinach", cat: "REGULAR", m: m(15, 2, 2, 0, 2), plant: true },
  { name: "Basil", cat: "REGULAR", m: m(2, 0, 0, 0, 0), plant: true },
  { name: "Pineapple", cat: "REGULAR", m: m(80, 1, 20, 0, 2), plant: true },
  { name: "Anchovies", cat: "REGULAR", m: m(120, 16, 0, 6, 0), plant: false },
  { name: "Red Onions", cat: "REGULAR", m: m(40, 1, 9, 0, 2), plant: true },
  { name: "Rosemary", cat: "REGULAR", m: m(2, 0, 0, 0, 0), plant: true },
  { name: "Berbere", cat: "REGULAR", m: m(20, 1, 3, 1, 2), plant: true },
];
export const topping = (n: string) => TOPPINGS.find((t) => t.name === n)!;

export interface Pick { name: string; extra: boolean }
export interface Config { signature?: SigType; size: SizeId; crust: CrustId; stuffed: boolean; toppings: Pick[]; sauces: SauceId[]; sides: SideId[] }

export function toppingPrice(name: string, s: SizeId, extra: boolean) {
  const c = CAT_PRICE[topping(name).cat]; const i = sizeIdx(s);
  return c.reg[i] + (extra ? c.extra[i] : 0);
}
/** Mirrors Pizza.getPrice(): base price + sum of topping prices. Crust, sauces, sides and stuffed crust add nothing. */
export const price = (c: Config) => size(c.size).price + c.toppings.reduce((s, t) => s + toppingPrice(t.name, c.size, t.extra), 0);

export const SIGS: Record<SigType, { type: SigType; name: string; am: string; amSay: string; amMeaning: string; desc: string; config: Config }> = {
  TIBS_SUPREME: {
    type: "TIBS_SUPREME", name: "Tibs Supreme", am: "ጥብስ", amSay: "tibs", amMeaning: "seared, pan-fried meat", desc: "Ethiopian-inspired seasoned beef pizza",
    config: { signature: "TIBS_SUPREME", size: "MEDIUM", crust: "REGULAR", stuffed: false, sauces: ["MARINARA"], sides: [],
      toppings: ["Seasoned Beef", "Red Onions", "Bell Peppers", "Mozzarella", "Rosemary", "Berbere"].map((name) => ({ name, extra: false })) },
  },
  TSOM_GARDEN: {
    type: "TSOM_GARDEN", name: "Tsom Garden", am: "ጾም", amSay: "tsom", amMeaning: "fasting", desc: "Plant-based vegetable pizza",
    config: { signature: "TSOM_GARDEN", size: "MEDIUM", crust: "REGULAR", stuffed: false, sauces: ["OLIVE_OIL"], sides: [],
      toppings: ["Mushrooms", "Spinach", "Onions", "Bell Peppers", "Tomatoes", "Basil"].map((name) => ({ name, extra: false })) },
  },
};

export const DRINK_SIZES: { id: DrinkSize; name: string; price: number }[] = [
  { id: "SMALL", name: "Small", price: 2.0 }, { id: "MEDIUM", name: "Medium", price: 2.5 }, { id: "LARGE", name: "Large", price: 3.0 },
];
export const FLAVORS = ["Coke", "Diet Coke", "Sprite", "Fanta", "Lemonade", "Water"];
export const KNOT_PRICE = 1.5;

export function nutrition(c: Config): Macro {
  const add = (a: Macro, b: Macro, k = 1): Macro => ({ kcal: a.kcal + b.kcal * k, protein: a.protein + b.protein * k, carbs: a.carbs + b.carbs * k, fat: a.fat + b.fat * k, fiber: a.fiber + b.fiber * k });
  let t = CRUSTS.find((x) => x.id === c.crust)!.m;
  if (c.stuffed) t = add(t, m(380, 22, 6, 30, 0));
  for (const s of c.sauces) t = add(t, SAUCES.find((x) => x.id === s)!.m);
  if (c.sides.includes("PARMESAN")) t = add(t, m(110, 10, 1, 7, 0));
  for (const p of c.toppings) t = add(t, topping(p.name).m, p.extra ? 1.6 : 1);
  const f = size(c.size).factor;
  return { kcal: t.kcal * f, protein: t.protein * f, carbs: t.carbs * f, fat: t.fat * f, fiber: t.fiber * f };
}
export const perSlice = (c: Config): Macro => { const n = nutrition(c), k = size(c.size).slices; return { kcal: n.kcal / k, protein: n.protein / k, carbs: n.carbs / k, fat: n.fat / k, fiber: n.fiber / k }; };
export const isPlant = (c: Config) => !c.stuffed && !c.sauces.includes("ALFREDO") && !c.sides.includes("PARMESAN") && !c.sauces.includes("PESTO") && c.toppings.every((t) => topping(t.name).plant);

export const money = (n: number) => `$${n.toFixed(2)}`;

export function describe(c: Config) {
  const s = size(c.size);
  const tops = c.toppings.map((t) => t.name + (t.extra ? " (extra)" : "")).join(", ");
  return `${s.name} ${s.inches}″ · ${CRUSTS.find((x) => x.id === c.crust)!.name} crust${c.stuffed ? ", stuffed" : ""}${c.sauces.length ? " · " + c.sauces.map((x) => SAUCES.find((y) => y.id === x)!.name).join(", ") : ""}${tops ? " · " + tops : ""}${c.sides.length ? " · " + c.sides.map((x) => SIDES.find((y) => y.id === x)!.name).join(", ") : ""}`;
}

/** Receipt text in the exact format of ReceiptService.generateReceipt(). */
export function backendDescription(c: Config): string {
  const s = size(c.size);
  const name = c.signature ? SIGS[c.signature].name : "Custom Pizza";
  return `${name}\nSize: ${c.size} (${s.inches} inches)\nCrust: ${CRUSTS.find((x) => x.id === c.crust)!.name}\nStuffed Crust: ${c.stuffed ? "Yes" : "No"}\nToppings: ${c.toppings.length ? c.toppings.map((t) => t.name + (t.extra ? " (Extra)" : "")).join(", ") : "None"}\nSauces: ${c.sauces.length ? c.sauces.map((x) => SAUCES.find((y) => y.id === x)!.name).join(", ") : "None"}\nSides: ${c.sides.length ? c.sides.map((x) => SIDES.find((y) => y.id === x)!.name).join(", ") : "None"}\nPrice: $${price(c).toFixed(2)}`;
}

export const PHOTOS = {
  A: { f: "photos/A.jpg", by: "Matthee", id: "TfRcoMs_f2Y", alt: "A lit restaurant front on a wet street at night, rain falling" },
  C: { f: "photos/C.jpg", by: "Sam Melchor", id: "eYfusaPyqV0", alt: "Rain running down a window, amber light behind it" },
  D: { f: "photos/D.jpg", by: "Valeriia Ruban", id: "lnxy5w2Mm6E", alt: "A restaurant counter under warm hanging bulbs" },
  E: { f: "photos/E.jpg", by: "Jahanzeb Ahsan", id: "nMwm6JeNxTI", alt: "Lanterns glowing over evening tables outside a restaurant" },
  F: { f: "photos/F.jpg", by: "Fabrizio Pullara", id: "vHRFraV4U00", alt: "A pizza on the peel at the mouth of a wood-fired oven" },
  G: { f: "photos/G.jpg", by: "Nik Owens", id: "40OJLYVWeeM", alt: "A pizza on a wooden board with the oven fire behind" },
  H: { f: "photos/H.jpg", by: "Edoardo Cuoghi", id: "L_xJ6LzGrv8", alt: "Hands scattering cheese over stretched dough" },
  I: { f: "photos/I.jpg", by: "Imad 786", id: "o30M5h-1D1o", alt: "Pizza with seared beef, peppers and mozzarella on a board" },
  K: { f: "photos/K.jpg", by: "Vit Ch", id: "Oxb84ENcFfU", alt: "Sliced vegetable pizza with mushrooms, tomatoes and greens" },
  L: { f: "photos/L.jpg", by: "iKshana Productions", id: "7eSYtfR6V9E", alt: "Red chili powder in a brass cup on dried chilies" },
  M: { f: "photos/M.jpg", by: "Amanuel Kebede", id: "v-NdnkoKEQs", alt: "Coffee poured from a clay jebena into a small cup" },
  N: { f: "photos/N.jpg", by: "Aurélien Lemasson-Théobald", id: "x00CzBt4Dfk", alt: "A blistered round pizza with basil" },
  O: { f: "photos/O.jpg", by: "Nikolett Emmert", id: "tJ1rhyZvUSo", alt: "Golden baked bread rolls in a tray" },
  P: { f: "photos/P.jpg", by: "blackieshoot", id: "zJnhOqGDru0", alt: "Cola poured over ice in a glass" },
  Q: { f: "photos/Q.jpg", by: "Zahrin Lukman", id: "VSNoQdimlQQ", alt: "Dried chilies, garlic, rosemary and spices on a board" },
  R: { f: "photos/R.jpg", by: "Polina Kuzovkova", id: "S7zZpgsIyYw", alt: "Autumn leaves floating on rain-rippled water" },
} as const;
export type PhotoKey = keyof typeof PHOTOS;
