import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { StoreProvider, useStore, itemTotal } from "./store";
import { Cursor, reduced, usePointerVars, useMagnetic } from "./motion";
import { Intro } from "./atmos";
import { money } from "./data";
import Home from "./pages/Home";
import Builder from "./pages/Builder";
import Intelligence from "./pages/Intelligence";
import { SigPage } from "./pages/Signature";
import { About, CartDrawer, Checkout, Confirmed, Menu, Orders, Sides } from "./pages/Pages";
import "./styles.css";

const NAV: [string, string][] = [["menu", "Menu"], ["build", "Build"], ["intelligence", "Intelligence"], ["orders", "Orders"], ["about", "About"]];

function Nav() {
  const { route, go, cart, setCartOpen, cartRef } = useStore();
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const mag = useMagnetic<HTMLButtonElement>(0.25);
  useEffect(() => { const f = () => setSolid(scrollY > 40); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const n = cart.reduce((s, i) => s + (i.kind === "knots" ? 1 : i.qty), 0);
  const nav = (r: string) => { setOpen(false); go(r); };
  return (
    <header className={`nav ${solid ? "solid" : ""} ${open ? "open" : ""}`}>
      <button className="skip" onClick={() => document.getElementById("main")?.focus()}>Skip to content</button>
      <button className="wm" onClick={() => nav("home")} aria-label="TENZA, home">TENZA</button>
      <nav aria-label="Main"><ul>{NAV.map(([r, l]) => <li key={r}><button className={route === r ? "on" : ""} aria-current={route === r ? "page" : undefined} onClick={() => nav(r)}>{l}</button></li>)}</ul></nav>
      <button className="nav-cart" ref={(el) => { cartRef.current = el; (mag as any).current = el; }} onClick={() => setCartOpen(true)} aria-label={`Your order, ${n} items`}>
        <span>Your order</span><i className={n ? "has" : ""}>{n}</i>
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
          <div><b>Eat</b>{[["menu", "Menu"], ["tibs-supreme", "Tibs Supreme"], ["tsom-garden", "Tsom Garden"], ["build", "Build your own"], ["sides", "Knots and drinks"]].map(([r, l]) => <button key={r} onClick={() => go(r)}>{l}</button>)}</div>
          <div><b>Know</b>{[["intelligence", "TENZA Intelligence"], ["about", "About TENZA"]].map(([r, l]) => <button key={r} onClick={() => go(r)}>{l}</button>)}</div>
          <div><b>Visit</b><span>Every evening, 4 – 11 pm</span><button onClick={() => { try { sessionStorage.removeItem("tenza-intro"); } catch { /* */ } location.hash = "home"; location.reload(); }}>Replay the opening</button></div>
        </div>
        <p className="foot-note">A design preview by Selamawit Gebnanaw. Menu and prices follow the TENZA backend; nutrition figures are illustrative estimates. Photography from Unsplash, credited on each image and on the About page.</p>
      </div>
    </footer>
  );
}

function Toast() {
  const { toast, setCartOpen, cart } = useStore();
  return (<div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">{toast && <><span>{toast}</span><button className="link" onClick={() => setCartOpen(true)}>View order · {money(cart.reduce((s, i) => s + itemTotal(i), 0))}</button></>}</div>);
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
    case "orders": return <Orders />;
    case "intelligence": return <Intelligence />;
    case "about": return <About />;
    default: return <Home />;
  }
}

function Shell() {
  const { route } = useStore();
  const [shown, setShown] = useState(route);
  const [phase, setPhase] = useState<"idle" | "in" | "out">("idle");
  const [intro, setIntro] = useState(() => { try { return !sessionStorage.getItem("tenza-intro"); } catch { return true; } });
  const first = useRef(true);
  usePointerVars();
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
  useEffect(() => { document.documentElement.classList.toggle("lock", intro); }, [intro]);
  const endIntro = () => { try { sessionStorage.setItem("tenza-intro", "1"); } catch { /* */ } setIntro(false); };
  return (
    <>
      <Cursor />
      <Nav />
      <main id="main" tabIndex={-1} className={`main ph-${phase}`}><View r={shown} /></main>
      <Footer />
      <CartDrawer />
      <Toast />
      <div className={`veil ${phase}`} aria-hidden><span>TENZA</span></div>
      {intro && <Intro onDone={endIntro} />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<StoreProvider><Shell /></StoreProvider>);
