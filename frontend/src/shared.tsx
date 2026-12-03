import React from "react";
import { api } from "./api/client";
import { useApi } from "./api/hooks";
import type { Dietary, Nutrients, PizzaConfig } from "./api/types";
import { Count } from "./motion";

/** Authoritative price for a pizza, straight from POST /api/pizzas/quote. */
export function usePizzaQuote(c: PizzaConfig | null, delay = 180) {
  return useApi((signal) => api.quotePizza(c!, signal), c ? JSON.stringify(c) : null, delay);
}

/** USDA-based nutrition for a pizza, from the AI service via Spring Boot. */
export function usePizzaNutrition(c: PizzaConfig | null, delay = 350) {
  return useApi((signal) => api.nutrition(c!, signal), c ? JSON.stringify(c) : null, delay);
}

export function Loading({ children = "Warming up", className = "" }: { children?: React.ReactNode; className?: string }) {
  return <p className={`steam ${className}`} role="status"><i /><i /><i /> {children}</p>;
}

export function Problem({ title, children, retry, className = "" }: { title: string; children?: React.ReactNode; retry?: () => void; className?: string }) {
  return (
    <div className={`problem ${className}`} role="alert">
      <p className="problem-t">{title}</p>
      {children && <p className="problem-b">{children}</p>}
      {retry && <button className="link" onClick={retry}>Try again</button>}
    </div>
  );
}

/** "About 192 kcal, 11 g protein and 1.4 g fiber a slice" with honest loading and offline states. */
export function SliceLine({ n, loading, offline, className = "" }: { n?: Nutrients; loading: boolean; offline: boolean; className?: string }) {
  if (n) return (
    <p className={className} aria-busy={loading}>
      About <Count value={n.kcal} /> kcal, <Count value={n.protein_g} decimals={1} /> g protein and <Count value={n.fiber_g} decimals={1} /> g fiber a slice <span className="est">USDA estimate</span>
    </p>
  );
  if (offline) return <p className={`${className} muted`}>Nutrition estimates are offline right now. Ordering still works.</p>;
  return <p className={`${className} muted`} aria-busy>Working out the nutrition…</p>;
}

export function DietTags({ d }: { d?: Dietary }) {
  if (!d) return null;
  return (
    <span className="diet">
      {d.vegan ? <span className="tag-g">Vegan</span> : d.vegetarian ? <span className="tag-g">Vegetarian</span> : null}
    </span>
  );
}
