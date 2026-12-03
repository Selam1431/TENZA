import { describe, expect, it, vi } from "vitest";
import { api, ApiError, newIdempotencyKey } from "../api/client";
import { mockApi } from "./helpers";

describe("api client", () => {
  it("sends the Idempotency-Key header on checkout", async () => {
    const { calls } = mockApi({ "POST /orders/checkout": () => ({ orderId: 7 }) });
    await api.checkout({ pizzas: [], drinks: [], garlicKnots: [{ quantity: 2 }], coffees: [] }, "key-12345678");
    expect(calls[0].headers["idempotency-key"]).toBe("key-12345678");
    expect(calls[0].headers["content-type"]).toBe("application/json");
  });

  it("turns Spring error bodies into ApiError with field messages", async () => {
    mockApi({ "POST /orders/calculate": [400, { status: 400, message: "Validation failed", errors: { "coffees[0].cups": "must be less than or equal to 20" } }] });
    const err = await api.calculate({ pizzas: [], drinks: [], garlicKnots: [], coffees: [{ cups: 99 }] }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toBe("Validation failed");
    expect(err.fieldErrors["coffees[0].cups"]).toMatch(/20/);
    expect(err.unavailable).toBe(false);
  });

  it("builds a readable message from Spring's validation body, which has no message field", async () => {
    mockApi({ "POST /orders/calculate": [400, { status: 400, error: "Validation Failed", errors: { "garlicKnots[0].quantity": "must be greater than or equal to 1" } }] });
    const err = await api.calculate({ pizzas: [], drinks: [], garlicKnots: [{ quantity: 0 }], coffees: [] }).catch((e) => e);
    expect(err.message).toBe("Validation Failed: garlicKnots[0].quantity must be greater than or equal to 1");
  });

  it("reports a network failure as unavailable (status 0)", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    const err = await api.menu().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
    expect(err.unavailable).toBe(true);
  });

  it("treats 503 from the AI proxy as unavailable", async () => {
    mockApi({ "POST /ai/chat": [503, { message: "The nutrition service is unavailable right now" }] });
    const err = await api.chat({ message: "hi" }).catch((e) => e);
    expect(err.unavailable).toBe(true);
  });

  it("makes keys the backend accepts", () => {
    for (let i = 0; i < 20; i++) expect(newIdempotencyKey()).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });
});
