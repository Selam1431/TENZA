import type {
  AiStatus, ChatRequest, ChatResponse, GuestReceipt, MenuResponse, NutritionReport, OrderQuote, OrderRequest,
  PizzaConfig, PizzaQuote, PlacedOrder, RecommendationRequest, RecommendationResponse,
} from "./types";

/** Every request goes to the same origin; Vite (dev) or nginx (Docker) forwards /api to Spring Boot. */
const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Field-level messages from Spring's validation handler, if any. */
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
  /** 0 = network failure; 503 = a dependency (database, AI service) is down. */
  get unavailable() { return this.status === 0 || this.status === 502 || this.status === 503 || this.status === 504; }
}

interface Opts { method?: string; body?: unknown; headers?: Record<string, string>; signal?: AbortSignal; timeoutMs?: number; text?: boolean }

async function request<T>(path: string, { method = "GET", body, headers = {}, signal, timeoutMs = 15000, text = false }: Opts = {}): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(new DOMException("timeout", "TimeoutError")), timeoutMs);
  const onAbort = () => ctrl.abort(signal?.reason);
  signal?.addEventListener("abort", onAbort);
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { Accept: text ? "text/plain" : "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    const timedOut = (e as Error)?.name === "TimeoutError" || ctrl.signal.reason?.name === "TimeoutError";
    throw new ApiError(timedOut ? "The kitchen took too long to answer. Please try again." : "Can't reach TENZA right now. Check your connection and try again.", 0);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let fieldErrors: Record<string, string> = {};
    try {
      const j = await res.json();
      if (typeof j?.message === "string") message = j.message;
      else if (typeof j?.detail === "string") message = j.detail;
      if (j?.errors && typeof j.errors === "object") {
        fieldErrors = j.errors;
        const first = Object.entries(fieldErrors)[0];
        if (typeof j?.message !== "string" && first) message = `${j.error ?? "Validation failed"}: ${first[0]} ${first[1]}`;
      }
    } catch { /* body was not JSON */ }
    throw new ApiError(message, res.status, fieldErrors);
  }
  return (text ? await res.text() : await res.json()) as T;
}

export const api = {
  menu: (signal?: AbortSignal) => request<MenuResponse>("/menu", { signal }),
  quotePizza: (pizza: PizzaConfig, signal?: AbortSignal) => request<PizzaQuote>("/pizzas/quote", { method: "POST", body: pizza, signal }),
  calculate: (order: OrderRequest, signal?: AbortSignal) => request<OrderQuote>("/orders/calculate", { method: "POST", body: order, signal }),
  /** The Idempotency-Key makes a retried or double-clicked checkout return the same order instead of a second one. */
  checkout: (order: OrderRequest, idempotencyKey: string) =>
    request<PlacedOrder>("/orders/checkout", { method: "POST", body: order, headers: { "Idempotency-Key": idempotencyKey }, timeoutMs: 20000 }),
  /** A customer's own receipt, opened with the private token from checkout. Order history is company-only (/admin). */
  guestReceipt: (token: string, signal?: AbortSignal) => request<GuestReceipt>(`/guest/receipts/${encodeURIComponent(token)}`, { signal }),
  guestReceiptDownloadUrl: (token: string) => `${BASE}/guest/receipts/${encodeURIComponent(token)}/download`,

  aiStatus: (signal?: AbortSignal) => request<AiStatus>("/ai/status", { signal, timeoutMs: 5000 }),
  nutrition: (pizza: PizzaConfig, signal?: AbortSignal) => request<NutritionReport>("/ai/nutrition", { method: "POST", body: pizza, signal, timeoutMs: 20000 }),
  recommendations: (req: RecommendationRequest, signal?: AbortSignal) =>
    request<RecommendationResponse>("/ai/recommendations", { method: "POST", body: req, signal, timeoutMs: 30000 }),
  chat: (req: ChatRequest, signal?: AbortSignal) =>
      request<ChatResponse>("/ai/chat", {
        method: "POST",
        body: req,
        signal,
        timeoutMs: 300000
      }),
};

export function newIdempotencyKey() {
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("");
}
