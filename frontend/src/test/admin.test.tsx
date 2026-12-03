import { describe, expect, it } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminApp, { SalesChart } from "../admin/AdminApp";
import { json, mockApi } from "./helpers";

const STATS = {
  from: null, to: null, totalOrders: 3, salesExcludingTax: 60.5, taxCollected: 6.23, totalCollected: 66.73, averageOrderValue: 20.17,
  salesByDay: [{ date: "2026-12-01", orders: 1, sales: 16.5, tax: 1.7 }, { date: "2026-12-03", orders: 2, sales: 44, tax: 4.53 }],
};
const ORDER = { orderId: 12, orderDateTime: "2026-12-03T18:30:00", subtotal: 16.5, taxRate: 0.103, taxAmount: 1.7, totalPrice: 18.2,
  items: [{ name: "Tsom Garden", description: "Tsom Garden\nSize: MEDIUM\nCrust: Whole Wheat\nPrice: $16.50", price: 16.5 }] };

describe("admin dashboard", () => {
  it("asks staff to sign in and sends the CSRF token with the form", async () => {
    document.cookie = "XSRF-TOKEN=abc123; path=/";
    let signedIn = false;
    const { calls } = mockApi({
      "GET /admin/session": () => (signedIn ? { authenticated: true, username: "manager" } : { authenticated: false }),
      "POST /admin/login": (_u, init) => {
        if (String(init.body).includes("password=right-password-1")) { signedIn = true; return { authenticated: true, username: "manager" }; }
        return json(401, { message: "Incorrect username or password." });
      },
      "GET /admin/stats": () => STATS,
      "GET /orders": () => [ORDER],
    });
    render(<AdminApp />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText("Username"), "manager");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("don't match");

    await user.clear(screen.getByLabelText("Password"));
    await user.type(screen.getByLabelText("Password"), "right-password-1");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Signed in as")).toBeInTheDocument();

    const login = calls.filter((c) => c.path === "/admin/login");
    expect(login[0].headers["x-xsrf-token"]).toBe("abc123");
    expect(login[0].headers["content-type"]).toBe("application/x-www-form-urlencoded");
  });

  it("shows figures exactly as the backend reports them", async () => {
    mockApi({
      "GET /admin/session": () => ({ authenticated: true, username: "manager" }),
      "GET /admin/stats": () => STATS,
      "GET /orders": () => [ORDER],
    });
    render(<AdminApp />);
    const kpis = await screen.findByRole("region", { name: "Key figures" });
    await waitFor(() => expect(within(kpis).getByText("$60.50")).toBeInTheDocument());
    expect(within(kpis).getByText("3")).toBeInTheDocument();
    expect(within(kpis).getByText("$6.23")).toBeInTheDocument();
    expect(within(kpis).getByText("$20.17")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /#12/ })).toBeInTheDocument();
  });

  it("opens an order with its receipt, download and print", async () => {
    mockApi({
      "GET /admin/session": () => ({ authenticated: true, username: "manager" }),
      "GET /admin/stats": () => STATS,
      "GET /orders": () => [ORDER],
      "GET /orders/12": () => ORDER,
      "GET /receipts/12": () => new Response("TENZA\nOrder ID: 12\nTOTAL: $18.20", { status: 200 }),
    });
    render(<AdminApp />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /#12/ }));
    expect(await screen.findByLabelText("Receipt for order 12")).toHaveTextContent("TOTAL: $18.20");
    expect(screen.getByText("Size: MEDIUM · Crust: Whole Wheat")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download receipt" })).toHaveAttribute("href", "/api/receipts/12/download");
    expect(screen.getByRole("button", { name: "Print receipt" })).toBeInTheDocument();
  });

  it("searches by order number and says when it doesn't exist", async () => {
    mockApi({
      "GET /admin/session": () => ({ authenticated: true, username: "manager" }),
      "GET /admin/stats": () => STATS,
      "GET /orders": () => [ORDER],
      "GET /orders/999": [404, { message: "Order not found with ID: 999" }],
    });
    render(<AdminApp />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Order history" }));
    await user.type(screen.getByLabelText("Order number"), "999");
    await user.click(screen.getByRole("button", { name: "Find" }));
    expect(await screen.findByText("There's no order #999.")).toBeInTheDocument();
  });

  it("returns to sign-in when the session has expired", async () => {
    mockApi({
      "GET /admin/session": () => ({ authenticated: true, username: "manager" }),
      "GET /admin/stats": [401, { message: "Admin sign-in required." }],
      "GET /orders": [401, { message: "Admin sign-in required." }],
    });
    render(<AdminApp />);
    expect(await screen.findByText(/Your session ended/)).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
  });

  it("charts every day in the range, including days without sales", () => {
    const { container } = render(<SalesChart days={STATS.salesByDay} range={{ from: "2026-12-01", to: "2026-12-03" }} />);
    expect(container.querySelectorAll("rect.adm-bar")).toHaveLength(3);
    expect(screen.getByRole("img")).toHaveAccessibleName(/3 days, \$60\.50 in total/);
  });
});
