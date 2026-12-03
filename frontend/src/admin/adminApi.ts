import { ApiError } from "../api/client";
import type { PlacedOrder } from "../api/types";

/**
 * Requests made by the company dashboard. The browser holds only an HttpOnly session cookie set by
 * Spring Security after sign-in; there are no credentials or secrets in this code. Changes (sign-in,
 * sign-out) carry the CSRF token Spring issues in the XSRF-TOKEN cookie.
 */
const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api";

export interface DailySales { date: string; orders: number; sales: number; tax: number }
export interface AdminStats {
  from: string | null; to: string | null;
  totalOrders: number; salesExcludingTax: number; taxCollected: number; totalCollected: number; averageOrderValue: number;
  salesByDay: DailySales[];
}
export interface Session { authenticated: boolean; username?: string }
export interface Range { from: string; to: string }

function xsrfToken() {
  const m = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  return m ? decodeURIComponent(m[1]) : "";
}

function query(range?: Partial<Range>) {
  const p = new URLSearchParams();
  if (range?.from) p.set("from", range.from);
  if (range?.to) p.set("to", range.to);
  const s = p.toString();
  return s ? `?${s}` : "";
}

async function call<T>(path: string, { method = "GET", form, text = false, signal }: { method?: string; form?: Record<string, string>; text?: boolean; signal?: AbortSignal } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: text ? "text/plain" : "application/json" };
  if (method !== "GET") headers["X-XSRF-TOKEN"] = xsrfToken();
  if (form) headers["Content-Type"] = "application/x-www-form-urlencoded";
  let res: Response;
  try {
    res = await fetch(BASE + path, { method, headers, credentials: "same-origin", body: form ? new URLSearchParams(form).toString() : undefined, signal });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ApiError("Can't reach the TENZA backend. Check that it's running and try again.", 0);
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try { const j = await res.json(); if (typeof j?.message === "string") message = j.message; } catch { /* not JSON */ }
    throw new ApiError(message, res.status);
  }
  return (text ? await res.text() : await res.json()) as T;
}

export const adminApi = {
  session: (signal?: AbortSignal) => call<Session>("/admin/session", { signal }),
  async login(username: string, password: string) {
    await adminApi.session(); // makes sure the CSRF cookie is present
    return call<Session>("/admin/login", { method: "POST", form: { username, password } });
  },
  async logout() {
    await adminApi.session(); // the CSRF token changes after sign-in
    await call<unknown>("/admin/logout", { method: "POST", text: true });
  },
  stats: (range: Partial<Range>, signal?: AbortSignal) => call<AdminStats>(`/admin/stats${query(range)}`, { signal }),
  orders: (range: Partial<Range>, signal?: AbortSignal) => call<PlacedOrder[]>(`/orders${query(range)}`, { signal }),
  order: (id: number, signal?: AbortSignal) => call<PlacedOrder>(`/orders/${id}`, { signal }),
  receipt: (id: number, signal?: AbortSignal) => call<string>(`/receipts/${id}`, { signal, text: true }),
  receiptDownloadUrl: (id: number) => `${BASE}/receipts/${id}/download`,
};
