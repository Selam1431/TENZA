import { lazy, StrictMode, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { StoreProvider, useStore } from "./store";
import { MenuProvider, money } from "./menu";
import { Cursor, reduced, usePointerVars, useMagnetic } from "./motion";
import { Intro, Rain } from "./atmos";
import { Loading, Problem } from "./shared";
import Home from "./pages/Home";
import Builder from "./pages/Builder";
import Intelligence from "./pages/Intelligence";
import { SigPage } from "./pages/Signature";
import { About, CartDrawer, Checkout, Confirmed, Menu, Sides } from "./pages/Pages";
import "./styles.css";

const NAV: [string, string][] = [["menu", "Menu"], ["build", "Build"], ["intelligence", "Intelligence"], ["about", "About"]];

function Nav() {
  const { route, go, cartCount, setCartOpen, cartRef } = useStore();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const mag = useMagnetic<HTMLButtonElement>(0.25);
  useEffect(() => { const f = () => setSolid(scrollY > 40); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const nav = (r: string) => { setOpen(false); go(r); };
  return (
    <header className={`nav ${solid ? "solid" : ""} ${open ? "open" : ""}`}>
      <button className="skip" onClick={() => document.getElementById("main")?.focus()}>Skip to content</button>
      <button className="wm" onClick={() => nav("home")} aria-label="TENZA, home">TENZA</button>
      <nav aria-label="Main"><ul>{NAV.map(([r, l]) => <li key={r}><button className={route === r ? "on" : ""} aria-current={route === r ? "page" : undefined} onClick={() => nav(r)}>{l}</button></li>)}</ul></nav>
      <button className="nav-cart" ref={(el) => { cartRef.current = el; (mag as { current: HTMLButtonElement | null }).current = el; }} onClick={() => setCartOpen(true)} aria-label={`Your order, ${cartCount} items`}>
        <span>Your order</span><i className={cartCount ? "has" : ""}>{cartCount}</i>
      </button>
      <button className="burger" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /></button>
    </header>
  );
}

function Footer() {
  const { go } = useStore();
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <p className="foot-wm" aria-hidden>TENZA</p>
        <div className="foot-cols">
          <div><b>Eat</b>{[["menu", "Menu"], ["tibs-supreme", "Tibs Supreme"], ["tsom-garden", "Tsom Garden"], ["build", "Build your own"], ["sides", "Knots, drinks and coffee"]].map(([r, l]) => <button key={r} onClick={() => go(r)}>{l}</button>)}</div>
          <div><b>Know</b>{[["intelligence", "TENZA Intelligence"], ["about", "About TENZA"]].map(([r, l]) => <button key={r} onClick={() => go(r)}>{l}</button>)}</div>
          <div><b>Visit</b><span>Not open yet: TENZA is a student project.</span><button onClick={() => { try { sessionStorage.removeItem("tenza-intro"); } catch { /* */ } location.hash = "home"; location.reload(); }}>Replay the opening</button></div>
        </div>
        <p className="foot-note">Built by Selamawit Gebnanaw. Menu, prices and receipts come from the TENZA backend; nutrition is estimated from USDA FoodData Central. Photography from Unsplash, credited on each image and on the About page.</p>
      </div>
    </footer>
  );
}

function Toast() {
  const { toast, setCartOpen, quote } = useStore();
  return (<div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast && <><span>{toast}</span><button className="link" onClick={() => setCartOpen(true)}>View order{quote.data ? ` · ${money(quote.data.totalPrice)}` : ""}</button></>}</div>);
}

function View({ r }: { r: string }) {
  switch (r) {
    case "menu": return <Menu />;
    case "tibs-supreme": return <SigPage type="TIBS_SUPREME" />;
    case "tsom-garden": return <SigPage type="TSOM_GARDEN" />;
    case "build": return <Builder />;
    case "sides": return <Sides />;
    case "checkout": return <Checkout />;
    case "confirmed": return <Confirmed />;
    case "intelligence": return <Intelligence />;
    case "about": return <About />;
    default: return <Home />;
  }
}

function Shell() {
  const { route } = useStore();
  const [shown, setShown] = useState(route);
  const [phase, setPhase] = useState<"idle" | "in" | "out">("idle");
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (route === shown) return;
    if (reduced()) { setShown(route); scrollTo(0, 0); return; }
    setPhase("in");
    const a = setTimeout(() => { setShown(route); scrollTo(0, 0); setPhase("out"); }, 480);
    const b = setTimeout(() => setPhase("idle"), 1200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [route]);
  useLayoutEffect(() => { document.body.dataset.route = shown; }, [shown]);
  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className={`main ph-${phase}`}><View r={shown} /></main>
      <Footer />
      <CartDrawer />
      <Toast />
      <div className={`veil ${phase}`} aria-hidden><span>TENZA</span></div>
    </>
  );
}

/** Shown until the menu arrives from Spring Boot, or if it can't be reached. */
function Waiting({ error, retry }: { error?: string; retry: () => void }) {
  return (
    <main id="main" className="waiting">
      <Rain density={0.12} />
      <div className="wrap">
        <p className="foot-wm" aria-hidden>TENZA</p>
        {error
          ? <Problem title="The kitchen isn't answering." retry={retry}>We couldn't load the menu ({error}). If you're running TENZA yourself, check that the backend is up.</Problem>
          : <Loading>Setting the table</Loading>}
      </div>
    </main>
  );
}

function App() {
  const [intro, setIntro] = useState(() => { try { return !sessionStorage.getItem("tenza-intro"); } catch { return true; } });
  usePointerVars();
  useEffect(() => { document.documentElement.classList.toggle("lock", intro); }, [intro]);
  const endIntro = () => { try { sessionStorage.setItem("tenza-intro", "1"); } catch { /* */ } setIntro(false); };
  return (
    <>
      <Cursor />
      <MenuProvider fallback={(s) => <Waiting {...s} />}>
        <StoreProvider><Shell /></StoreProvider>
      </MenuProvider>
      {intro && <Intro onDone={endIntro} />}
    </>
  );
}

// The company's back office lives at /admin. It is loaded only there, and every request it makes is checked by Spring Security.
const AdminApp = lazy(() => import("./admin/AdminApp"));
const isAdmin = location.pathname === "/admin" || location.pathname.startsWith("/admin/");

createRoot(document.getElementById("root")!).render(
  <StrictMode>{isAdmin ? <Suspense fallback={null}><AdminApp /></Suspense> : <App />}</StrictMode>,
);
