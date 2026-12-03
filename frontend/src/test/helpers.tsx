import { vi } from "vitest";
import menuJson from "./menu.json";
import type { MenuResponse } from "../api/types";

export const MENU = menuJson as unknown as MenuResponse;

type Handler = (url: string, init: RequestInit & { body?: string }) => unknown | Promise<unknown>;
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Replaces fetch with a router: { "POST /orders/checkout": handler }. Unmatched requests fail the test loudly. */
export function mockApi(routes: Record<string, Handler | [number, unknown]>) {
  const calls: { method: string; path: string; headers: Record<string, string>; body?: unknown }[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const method = (init.method ?? "GET").toUpperCase();
    const path = url.replace(/^.*\/api/, "").split("?")[0];
    const headers = Object.fromEntries(Object.entries((init.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));
    const raw = init.body ? String(init.body) : undefined;
    let body: unknown = raw;
    try { body = raw ? JSON.parse(raw) : undefined; } catch { /* form-encoded body (admin sign-in) */ }
    calls.push({ method, path, headers, body });
    const r = routes[`${method} ${path}`];
    if (!r) return json(404, { message: `No mock for ${method} ${path}` });
    if (Array.isArray(r)) return json(r[0], r[1]);
    const out = await r(url, init as RequestInit & { body?: string });
    return out instanceof Response ? out : json(200, out);
  });
  vi.stubGlobal("fetch", fn);
  return { calls, fn };
}
export { json };
