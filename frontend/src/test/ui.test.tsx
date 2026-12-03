import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MenuProvider, signatureConfig, StaticMenu } from "../menu";
import { StoreProvider, type Item } from "../store";
import { Checkout, Confirmed } from "../pages/Pages";
import { ROUTES } from "../store";
import Builder from "../pages/Builder";
import Intelligence from "../pages/Intelligence";
import { json, MENU, mockApi } from "./helpers";

const QUOTE = { items: [{ name: "Tsom Garden", description: "Tsom Garden", price: 16.5 }], subtotal: 16.5, taxRate: 0.103, taxAmount: 1.7, totalPrice: 18.2 };
const PLACED = { orderId: 41, orderDateTime: "2026-12-01T19:00:00", ...QUOTE };

function withCart(items: Item[]) { localStorage.setItem("tenza-cart", JSON.stringify(items)); }
const tsomItem: Item = { uid: "a", kind: "pizza", config: signatureConfig(MENU, "TSOM_GARDEN"), qty: 1 };
const wrap = (ui: React.ReactNode) => render(<StaticMenu menu={MENU}><StoreProvider>{ui}</StoreProvider></StaticMenu>);

describe("checkout", () => {
  it("shows subtotal, tax and total exactly as the backend calculated them", async () => {
    withCart([tsomItem]);
    mockApi({ "POST /orders/calculate": () => QUOTE });
    wrap(<Checkout />);
    const sum = await screen.findByText("Subtotal");
    const box = sum.closest(".sum") as HTMLElement;
    await waitFor(() => expect(within(box).getByText("$18.20")).toBeInTheDocument());
    expect(within(box).getByText("$1.70")).toBeInTheDocument();
    expect(within(box).getByText(/Sales tax \(10\.3%, Bellevue, WA\)/)).toBeInTheDocument();
  });

  it("sends one checkout request however many times the button is pressed", async () => {
    withCart([tsomItem]);
    let release!: () => void;
    const { calls } = mockApi({
      "POST /orders/calculate": () => QUOTE,
      "POST /orders/checkout": () => new Promise((r) => { release = () => r(json(201, PLACED)); }),
    });
    wrap(<Checkout />);
    const btn = await screen.findByRole("button", { name: /Place order · \$18\.20/ });
    const user = userEvent.setup();
    await user.click(btn);
    await user.click(btn);
    await user.dblClick(btn);
    release();
    await waitFor(() => expect(calls.filter((c) => c.path === "/orders/checkout")).toHaveLength(1));
  });

  it("reuses the same Idempotency-Key when retrying after a lost connection", async () => {
    withCart([tsomItem]);
    let attempt = 0;
    const { calls } = mockApi({
      "POST /orders/calculate": () => QUOTE,
      "POST /orders/checkout": () => { attempt++; if (attempt === 1) throw new TypeError("network down"); return json(201, PLACED); },
    });
    // mockApi's handler throwing becomes a rejected fetch, like a dropped connection
    wrap(<Checkout />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Place order · \$18\.20/ }));
    expect(await screen.findByText(/Trying again is safe/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Place order/ }));
    await waitFor(() => expect(attempt).toBe(2));
    const keys = calls.filter((c) => c.path === "/orders/checkout").map((c) => c.headers["idempotency-key"]);
    expect(keys[0]).toBeTruthy();
    expect(keys[1]).toBe(keys[0]);
  });

  it("shows the backend's reason when an order is refused", async () => {
    withCart([tsomItem]);
    mockApi({ "POST /orders/calculate": () => QUOTE, "POST /orders/checkout": [400, { message: "Invalid topping: Truffle" }] });
    wrap(<Checkout />);
    await userEvent.setup().click(await screen.findByRole("button", { name: /Place order · \$18\.20/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid topping: Truffle");
  });
});

describe("builder", () => {
  it("displays the price the backend quotes, not one it works out itself", async () => {
    const { calls } = mockApi({
      "POST /pizzas/quote": () => ({ name: "Custom Pizza", description: "", price: 42.42 }),
      "POST /ai/nutrition": [503, { message: "The nutrition service is unavailable right now" }],
    });
    wrap(<Builder />);
    expect(await screen.findByText("$42.42")).toBeInTheDocument();
    expect(calls.find((c) => c.path === "/pizzas/quote")!.body).toMatchObject({ size: "MEDIUM", crust: "REGULAR" });
    expect(await screen.findByText(/Nutrition estimates are offline/)).toBeInTheDocument();
  });

  it("offers every crust from the menu, including whole wheat", async () => {
    mockApi({ "POST /pizzas/quote": () => ({ price: 12 }), "POST /ai/nutrition": [503, {}] });
    wrap(<Builder />);
    await userEvent.setup().click(screen.getByRole("button", { name: /^2\s*Crust$/ }));
    for (const c of MENU.crusts) expect(screen.getByRole("button", { name: new RegExp(c.displayName) })).toBeInTheDocument();
  });
});

describe("menu loading", () => {
  it("shows an error with a retry when the backend is down, then recovers", async () => {
    let up = false;
    mockApi({ "GET /menu": () => (up ? MENU : json(503, { message: "Database unavailable" })) });
    render(<MenuProvider fallback={({ error, retry }) => error ? <button onClick={retry}>retry: {error}</button> : <p>loading</p>}><p>menu ready</p></MenuProvider>);
    const btn = await screen.findByRole("button", { name: /Database unavailable/ });
    up = true;
    await userEvent.setup().click(btn);
    expect(await screen.findByText("menu ready")).toBeInTheDocument();
  });
});

describe("customer receipt", () => {
  const TOKEN = "Q2hlY2tvdXQtdG9rZW4tZm9yLW9yZGVyLTQxLXRlc3Rz";
  const RECEIPT = "TENZA\nOrder ID: 41\nTsom Garden\nSUBTOTAL: $16.50\nSALES TAX (10.30%): $1.70\nTOTAL: $18.20";

  it("shows only the new order's receipt, fetched with its private token", async () => {
    sessionStorage.setItem("tenza-last-order", JSON.stringify({ ...PLACED, receiptToken: TOKEN }));
    const { calls } = mockApi({ [`GET /guest/receipts/${TOKEN}`]: () => ({ order: PLACED, receipt: RECEIPT }) });
    wrap(<Confirmed />);
    expect(await screen.findByLabelText("Receipt for order 41")).toHaveTextContent("TOTAL: $18.20");
    expect(screen.getByRole("link", { name: "Download receipt" })).toHaveAttribute("href", `/api/guest/receipts/${TOKEN}/download`);
    expect(screen.getByRole("button", { name: "Print receipt" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continue shopping/ })).toBeInTheDocument();
    expect(calls.map((c) => c.path)).toEqual([`/guest/receipts/${TOKEN}`]);
    expect(screen.queryByText(/Order history/)).not.toBeInTheDocument();
  });

  it("never asks for other orders when there is no new one", () => {
    const { calls } = mockApi({});
    wrap(<Confirmed />);
    expect(screen.getByText("No new order")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continue shopping/ })).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it("has no public order-history page", () => {
    expect(ROUTES).not.toContain("orders");
  });
});

describe("TENZA Intelligence", () => {
  const nutrition = {
    pizza: signatureConfig(MENU, "TIBS_SUPREME"), slices: 8, servingDescription: "1 slice (1/8 of a 12-inch pizza), about 92 g", servingGrams: 92, totalGrams: 736, proteinPer100Kcal: 5.7,
    whole: { kcal: 1536, protein_g: 88, carbs_g: 157, fat_g: 60, saturated_fat_g: 26, fiber_g: 11, sugar_g: 20, sodium_mg: 3456 },
    perServing: { kcal: 192, protein_g: 11, carbs_g: 19.6, fat_g: 7.5, saturated_fat_g: 3.3, fiber_g: 1.4, sugar_g: 2.5, sodium_mg: 432 },
    ingredients: [], dietary: { vegan: false, vegetarian: false, contains: ["beef", "dairy", "gluten"] }, dataSource: "USDA FoodData Central", disclaimer: "Estimate",
  };

  it("shows all eight nutrients and the serving size", async () => {
    mockApi({ "POST /ai/nutrition": () => nutrition, "GET /ai/status": () => ({ status: "UP", llm: { provider: "ollama", available: false } }), "POST /ai/recommendations": [503, {}] });
    wrap(<Intelligence />);
    expect(await screen.findByText("1 slice (1/8 of a 12-inch pizza), about 92 g")).toBeInTheDocument();
    for (const n of ["Calories", "Protein", "Carbohydrates", "Fiber", "Sugars", "Fat", "Saturated fat", "Sodium"]) expect(screen.getAllByText(n).length).toBeGreaterThan(0);
    expect(screen.getByText(/can't guarantee any dish is allergen-free/)).toBeInTheDocument();
  });

  it("keeps working when the AI service is down", async () => {
    mockApi({ "POST /ai/nutrition": [503, { message: "down" }], "GET /ai/status": () => ({ status: "DOWN" }), "POST /ai/recommendations": [503, { message: "down" }], "POST /ai/chat": [503, { message: "down" }] });
    wrap(<Intelligence />);
    expect(await screen.findByText("Nutrition is offline right now.")).toBeInTheDocument();
    expect(await screen.findByText("Recommendations are offline right now.")).toBeInTheDocument();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Your question"), "What is berbere?{enter}");
    expect(await screen.findByText(/TENZA Intelligence is offline right now/)).toBeInTheDocument();
  });

  it("adds an AI suggestion to the cart priced by the backend quote", async () => {
    const pizza = { ...signatureConfig(MENU, "TSOM_GARDEN"), crust: "WHOLE_WHEAT" };
    const suggestion = { title: "Built for vegan and more fiber", kind: "custom", pizza, perServing: nutrition.perServing, whole: nutrition.whole, dietary: { vegan: true, vegetarian: true, contains: [] }, changes: { added: [], removed: [], extra: [] }, matchedGoals: ["VEGAN"], explanation: "", quote: { name: "Tsom Garden", description: "", price: 17.7 } };
    const { calls } = mockApi({
      "POST /ai/nutrition": () => nutrition, "GET /ai/status": () => ({ status: "UP" }), "POST /ai/recommendations": [503, {}],
      "POST /ai/chat": () => ({ answer: "Try this one.", intent: "build", suggestions: [suggestion], comparison: [], source: "rules", llm: { provider: "ollama", available: false }, disclaimer: "" }),
      "POST /orders/calculate": () => QUOTE,
    });
    wrap(<Intelligence />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Your question"), "high fiber vegan please{enter}");
    await user.click(await screen.findByRole("button", { name: "Add to order · $17.70" }));
    await waitFor(() => expect(calls.some((c) => c.path === "/orders/calculate")).toBe(true));
    const sent = calls.filter((c) => c.path === "/orders/calculate").at(-1)!.body as { pizzas: { crust: string }[] };
    expect(sent.pizzas[0].crust).toBe("WHOLE_WHEAT");
    expect(calls.find((c) => c.path === "/ai/chat")!.body).toMatchObject({ message: "high fiber vegan please" });
    vi.restoreAllMocks();
  });
});
