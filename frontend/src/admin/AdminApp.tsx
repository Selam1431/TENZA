import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError } from "../api/client";
import type { PlacedOrder } from "../api/types";
import { printReceipt } from "../printReceipt";
import { adminApi, type AdminStats, type DailySales, type Range, type Session } from "./adminApi";
import "./admin.css";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (n: number | undefined) => (n == null ? "—" : usd.format(n));
const dateTime = (s: string) => new Date(s).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };

const PRESETS: { label: string; range: () => Range }[] = [
  { label: "Today", range: () => ({ from: iso(new Date()), to: iso(new Date()) }) },
  { label: "7 days", range: () => ({ from: daysAgo(6), to: iso(new Date()) }) },
  { label: "30 days", range: () => ({ from: daysAgo(29), to: iso(new Date()) }) },
  { label: "All time", range: () => ({ from: "", to: "" }) },
];

/** Company back office: sign-in, then sales overview and the complete order history. */
export default function AdminApp() {
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "TENZA Back office";
    const meta = document.createElement("meta");
    meta.name = "robots"; meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    adminApi.session().then(setSession, (e: ApiError) => { setError(e.message); setSession({ authenticated: false }); });
    return () => meta.remove();
  }, []);

  const signedOut = useCallback((message: string | null) => { setNotice(message); setSession({ authenticated: false }); }, []);

  return (
    <div className="adm">
      {session === null
        ? <p className="adm-loading" role="status">Checking your sign-in…</p>
        : session.authenticated
          ? <Dashboard username={session.username ?? "admin"} onSignedOut={signedOut} />
          : <Login notice={notice ?? error} onSignedIn={(s) => { setNotice(null); setError(null); setSession(s); }} />}
    </div>
  );
}

/* ---------- Sign in ---------- */
function Login({ notice, onSignedIn }: { notice: string | null; onSignedIn: (s: Session) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const s = await adminApi.login(username.trim(), password);
      setPassword("");
      onSignedIn(s);
    } catch (err) {
      const status = (err as ApiError).status;
      setError(status === 401 ? "That username and password don't match." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="adm-login">
      <form className="adm-card adm-login-card" onSubmit={submit} aria-labelledby="adm-login-h">
        <p className="adm-brand">TENZA <span>Back office</span></p>
        <h1 id="adm-login-h">Sign in to see orders and sales</h1>
        {notice && <p className="adm-note" role="status">{notice}</p>}
        <label>Username<input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p className="adm-error" role="alert">{error}</p>}
        <button className="adm-btn primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <p className="adm-fine">For TENZA staff only. Customers can see their receipt right after checkout. <a href="/">Back to the website</a></p>
      </form>
    </main>
  );
}

/* ---------- Dashboard ---------- */
type Tab = "overview" | "orders";

function Dashboard({ username, onSignedOut }: { username: string; onSignedOut: (message: string | null) => void }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [range, setRange] = useState<Range>(PRESETS[3].range());
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<PlacedOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [selected, setSelected] = useState<number | null>(null);

  const fail = useCallback((e: unknown) => {
    if ((e as Error)?.name === "AbortError") return;
    const err = e as ApiError;
    if (err.status === 401) onSignedOut("Your session ended. Sign in again to continue.");
    else setError(err.message);
  }, [onSignedOut]);

  const ctrl = useRef<AbortController | null>(null);
  const load = useCallback(() => {
    ctrl.current?.abort();
    const c = new AbortController(); ctrl.current = c;
    setLoading(true); setError(null);
    Promise.all([adminApi.stats(range, c.signal), adminApi.orders(range, c.signal)])
      .then(([s, o]) => { if (c.signal.aborted) return; setStats(s); setOrders(o); setUpdatedAt(new Date()); })
      .catch(fail)
      .finally(() => { if (!c.signal.aborted) setLoading(false); });
  }, [range, fail]);

  useEffect(() => { load(); return () => ctrl.current?.abort(); }, [load]);
  // New orders show up without a manual refresh while the dashboard is open.
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 30_000);
    const onFocus = () => load();
    addEventListener("focus", onFocus);
    return () => { clearInterval(t); removeEventListener("focus", onFocus); };
  }, [load]);

  const signOut = async () => {
    try { await adminApi.logout(); } catch { /* the session is gone either way */ }
    onSignedOut("You're signed out.");
  };
  const open = (id: number) => { setSelected(id); setTab("orders"); };
  const badRange = !!range.from && !!range.to && range.to < range.from;

  return (
    <>
      <header className="adm-top">
        <p className="adm-brand">TENZA <span>Back office</span></p>
        <nav aria-label="Dashboard sections">
          {(["overview", "orders"] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? "on" : ""} aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>
              {t === "overview" ? "Overview" : "Order history"}
            </button>
          ))}
        </nav>
        <div className="adm-user">
          <span>Signed in as <b>{username}</b></span>
          <a href="/" className="adm-link">Website</a>
          <button className="adm-btn" onClick={signOut}>Sign out</button>
        </div>
      </header>

      <main className="adm-main">
        <section className="adm-filters" aria-label="Date range">
          <div className="adm-presets" role="group" aria-label="Quick ranges">
            {PRESETS.map((p) => {
              const r = p.range();
              const on = r.from === range.from && r.to === range.to;
              return <button key={p.label} className={on ? "on" : ""} aria-pressed={on} onClick={() => setRange(r)}>{p.label}</button>;
            })}
          </div>
          <label>From<input type="date" value={range.from} max={range.to || undefined} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} /></label>
          <label>To<input type="date" value={range.to} min={range.from || undefined} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} /></label>
          <button className="adm-btn" onClick={load} disabled={loading || badRange}>{loading ? "Refreshing…" : "Refresh"}</button>
          <span className="adm-fine" aria-live="polite">{updatedAt ? `Updated ${updatedAt.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}` : ""}</span>
        </section>
        {badRange && <p className="adm-error" role="alert">The end date is before the start date.</p>}
        {error && !badRange && <p className="adm-error" role="alert">{error} <button className="adm-link" onClick={load}>Try again</button></p>}

        {tab === "overview"
          ? <Overview stats={stats} orders={orders} range={range} onOpen={open} />
          : <History orders={orders} selected={selected} onSelect={setSelected} onAuthError={fail} />}
      </main>
    </>
  );
}

function Overview({ stats, orders, range, onOpen }: { stats: AdminStats | null; orders: PlacedOrder[] | null; range: Range; onOpen: (id: number) => void }) {
  const kpis: [string, string, string][] = stats ? [
    ["Total orders", String(stats.totalOrders), "Orders placed in this range"],
    ["Sales excluding tax", money(stats.salesExcludingTax), "Sum of order subtotals"],
    ["Tax collected", money(stats.taxCollected), "Sales tax on those orders"],
    ["Average order value", money(stats.averageOrderValue), "Subtotal per order, before tax"],
  ] : [];
  return (
    <>
      <section className="adm-kpis" aria-label="Key figures">
        {stats ? kpis.map(([label, value, hint]) => (
          <div key={label} className="adm-card adm-kpi"><p>{label}</p><b>{value}</b><span>{hint}</span></div>
        )) : [0, 1, 2, 3].map((i) => <div key={i} className="adm-card adm-kpi skel" aria-hidden><p>&nbsp;</p><b>&nbsp;</b><span>&nbsp;</span></div>)}
      </section>
      <div className="adm-split">
        <section className="adm-card adm-chart-card" aria-labelledby="adm-chart-h">
          <div className="adm-card-head"><h2 id="adm-chart-h">Sales by day</h2><span className="adm-fine">Subtotal before tax</span></div>
          {stats ? <SalesChart days={stats.salesByDay} range={range} /> : <p className="adm-fine">Loading…</p>}
        </section>
        <section className="adm-card" aria-labelledby="adm-recent-h">
          <div className="adm-card-head"><h2 id="adm-recent-h">Recent orders</h2></div>
          {!orders ? <p className="adm-fine">Loading…</p>
            : !orders.length ? <p className="adm-empty">No orders in this range yet.</p>
            : (
              <ul className="adm-recent">
                {orders.slice(0, 6).map((o) => (
                  <li key={o.orderId}>
                    <button onClick={() => onOpen(o.orderId)}>
                      <b>#{o.orderId}</b>
                      <span>{dateTime(o.orderDateTime)}<br /><small>{o.items.map((i) => i.name).join(", ")}</small></span>
                      <em>{money(o.totalPrice)}</em>
                    </button>
                  </li>
                ))}
              </ul>
            )}
        </section>
      </div>
    </>
  );
}

/** Daily sales as bars. Days without orders are shown as zero so gaps are visible. */
export function SalesChart({ days, range }: { days: DailySales[]; range: Range }) {
  const series = useMemo(() => fillDays(days, range), [days, range]);
  const [hover, setHover] = useState<number | null>(null);
  if (!series.length) return <p className="adm-empty">No sales in this range yet.</p>;
  const W = 640, H = 220, L = 52, B = 26, T = 10;
  const max = niceMax(Math.max(...series.map((d) => d.sales)));
  const bw = (W - L) / series.length;
  const barW = Math.max(1, Math.min(bw * 0.7, 44));
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const ticks = [0, max / 2, max];
  const every = Math.ceil(series.length / 8);
  const total = series.reduce((s, d) => s + d.sales, 0);
  const h = hover != null ? series[hover] : null;
  return (
    <figure className="adm-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Sales before tax by day, ${series.length} days, ${money(total)} in total`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} className="adm-grid" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="adm-tick">{usd.format(t).replace(/\.00$/, "")}</text>
          </g>
        ))}
        {series.map((d, i) => (
          <g key={d.date} onMouseEnter={() => setHover(i)}>
            <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill="transparent" />
            <rect x={L + i * bw + (bw - barW) / 2} y={y(d.sales)} width={barW} height={Math.max(0, H - B - y(d.sales))} rx={Math.min(3, bw * 0.2)} className={hover === i ? "adm-bar on" : "adm-bar"}>
              <title>{`${d.date}: ${money(d.sales)} from ${d.orders} order${d.orders === 1 ? "" : "s"}`}</title>
            </rect>
            {i % every === 0 && <text x={L + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="adm-tick">{shortDate(d.date)}</text>}
          </g>
        ))}
      </svg>
      <figcaption className="adm-fine" aria-live="polite">
        {h ? <><b>{shortDate(h.date)}</b>: {money(h.sales)} from {h.orders} order{h.orders === 1 ? "" : "s"}, {money(h.tax)} tax</> : "Hover a bar to see that day."}
      </figcaption>
    </figure>
  );
}

const shortDate = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
function niceMax(v: number) {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v) ?? v;
}
function fillDays(days: DailySales[], range: Range): DailySales[] {
  if (!days.length) return [];
  const start = range.from || days[0].date;
  const end = range.to || days[days.length - 1].date;
  const span = (Date.parse(end) - Date.parse(start)) / 86_400_000;
  if (span > 120 || span < 0) return days;
  const byDate = new Map(days.map((d) => [d.date, d]));
  const out: DailySales[] = [];
  for (let d = new Date(`${start}T12:00:00`); iso(d) <= end; d.setDate(d.getDate() + 1)) {
    const k = iso(d);
    out.push(byDate.get(k) ?? { date: k, orders: 0, sales: 0, tax: 0 });
  }
  return out;
}

/* ---------- Complete order history ---------- */
function History({ orders, selected, onSelect, onAuthError }: { orders: PlacedOrder[] | null; selected: number | null; onSelect: (id: number | null) => void; onAuthError: (e: unknown) => void }) {
  const [search, setSearch] = useState("");
  const [searchMsg, setSearchMsg] = useState<string | null>(null);
  const [shown, setShown] = useState(50);
  const find = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = Number(search.trim().replace(/^#/, ""));
    if (!Number.isInteger(id) || id <= 0) { setSearchMsg("Enter an order number, like 42."); return; }
    setSearchMsg(null);
    try {
      await adminApi.order(id);
      onSelect(id);
    } catch (err) {
      if ((err as ApiError).status === 404) setSearchMsg(`There's no order #${id}.`);
      else onAuthError(err);
    }
  };
  const list = orders ?? [];
  return (
    <div className="adm-history">
      <section className="adm-card adm-orders" aria-labelledby="adm-hist-h">
        <div className="adm-card-head">
          <h2 id="adm-hist-h">Order history {orders && <span className="adm-count">{list.length}</span>}</h2>
          <form className="adm-search" role="search" onSubmit={find}>
            <label className="sr">Find an order by number</label>
            <input inputMode="numeric" placeholder="Order #" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Order number" />
            <button className="adm-btn">Find</button>
          </form>
        </div>
        {searchMsg && <p className="adm-note" role="status">{searchMsg}</p>}
        {!orders ? <p className="adm-fine">Loading…</p>
          : !list.length ? <p className="adm-empty">No orders in this range. Try a wider date range.</p>
          : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead><tr><th scope="col">Order</th><th scope="col">Placed</th><th scope="col">Items</th><th scope="col" className="num">Subtotal</th><th scope="col" className="num">Tax</th><th scope="col" className="num">Total</th></tr></thead>
                <tbody>
                  {list.slice(0, shown).map((o) => (
                    <tr key={o.orderId} className={selected === o.orderId ? "on" : ""}>
                      <th scope="row"><button onClick={() => onSelect(o.orderId)} aria-pressed={selected === o.orderId}>#{o.orderId}</button></th>
                      <td>{dateTime(o.orderDateTime)}</td>
                      <td className="items">{o.items.map((i) => i.name).join(", ")}</td>
                      <td className="num">{money(o.subtotal)}</td>
                      <td className="num">{money(o.taxAmount)}</td>
                      <td className="num"><b>{money(o.totalPrice)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {list.length > shown && <button className="adm-btn wide" onClick={() => setShown((n) => n + 50)}>Show {Math.min(50, list.length - shown)} more</button>}
            </div>
          )}
      </section>
      <aside className="adm-card adm-detail" aria-label="Order details">
        {selected == null ? <p className="adm-empty">Choose an order to see its details and receipt.</p> : <OrderDetail id={selected} onAuthError={onAuthError} onClose={() => onSelect(null)} />}
      </aside>
    </div>
  );
}

function OrderDetail({ id, onAuthError, onClose }: { id: number; onAuthError: (e: unknown) => void; onClose: () => void }) {
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const c = new AbortController();
    setOrder(null); setReceipt(null); setError(null);
    Promise.all([adminApi.order(id, c.signal), adminApi.receipt(id, c.signal)])
      .then(([o, r]) => { setOrder(o); setReceipt(r); })
      .catch((e) => { if ((e as Error)?.name === "AbortError") return; if ((e as ApiError).status === 401) onAuthError(e); else setError((e as Error).message); });
    return () => c.abort();
  }, [id, onAuthError]);
  if (error) return <p className="adm-error" role="alert">{error}</p>;
  if (!order || receipt == null) return <p className="adm-fine" role="status">Loading order #{id}…</p>;
  return (
    <div className="adm-order">
      <div className="adm-card-head">
        <h2>Order #{order.orderId}</h2>
        <button className="adm-link" onClick={onClose}>Close</button>
      </div>
      <p className="adm-fine">{dateTime(order.orderDateTime)}</p>
      <ul className="adm-lines">
        {order.items.map((it, k) => (
          <li key={k}>
            <div><b>{it.name}</b><span>{it.description.split("\n").slice(1).filter((l) => !/^Price:/.test(l)).join(" · ")}</span></div>
            <em>{money(it.price)}</em>
          </li>
        ))}
      </ul>
      <dl className="adm-totals">
        <div><dt>Subtotal</dt><dd>{money(order.subtotal)}</dd></div>
        <div><dt>Sales tax ({(order.taxRate * 100).toFixed(2)}%)</dt><dd>{money(order.taxAmount)}</dd></div>
        <div className="grand"><dt>Total</dt><dd>{money(order.totalPrice)}</dd></div>
      </dl>
      <div className="adm-actions">
        <a className="adm-btn" href={adminApi.receiptDownloadUrl(order.orderId)} download={`TENZA-Order-${order.orderId}.txt`}>Download receipt</a>
        <button className="adm-btn" onClick={() => printReceipt(receipt, `TENZA order ${order.orderId}`)}>Print receipt</button>
      </div>
      <div className="receipt adm-receipt"><pre aria-label={`Receipt for order ${order.orderId}`}>{receipt}</pre></div>
    </div>
  );
}
