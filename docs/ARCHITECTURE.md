# Architecture

```
Browser ──► frontend (nginx) ──/api──► backend (Spring Boot) ──► database (PostgreSQL)
                                          │   ▲
                                 /api/ai/* │   │ GET /api/menu
                                          ▼   │
                                       ai-service (FastAPI) ──► Ollama or Anthropic (optional)
```

## Who owns what

| Concern | Owner | Why |
|---|---|---|
| Menu, prices, tax, orders, receipts | Spring Boot | One source of truth. The frontend never adds up prices; it shows what `/api/orders/calculate` and `/api/pizzas/quote` return. |
| Nutrition numbers | AI service (`nutrition.py`) | Plain arithmetic over USDA values and fixed portions, so results are repeatable and testable. |
| Recommendations | AI service (`recommender.py`) | A search over real menu items fetched from the backend. |
| Understanding questions, wording answers | Optional LLM | Only parses intent and rephrases computed facts. A number guard throws away any answer that contains a number the code didn't produce. |
| Look and feel | Frontend | The approved rainy-autumn design, ported unchanged. |

## Request paths

- The browser only talks to its own origin. nginx (production) or Vite (development) forwards `/api` to the backend, so no CORS is needed and the AI service is never exposed.
- AI calls go browser → backend `/api/ai/*` → AI service. The backend validates every pizza the AI suggests (Bean Validation plus `OrderService.quotePizza`) and attaches its own price. Invalid suggestions are dropped and counted in `rejectedSuggestions`.
- The AI service reads the live menu from `GET /api/menu` (cached 60 s), so a topping removed from the backend disappears from recommendations too.

## Failure behaviour

| Down | What still works |
|---|---|
| LLM | Everything. The assistant switches to rule-based understanding and answers. |
| AI service | Menu, builder, cart, checkout, receipts. Nutrition panels show an "offline" message; `/api/ai/*` returns 503. |
| Backend | The site shows "The kitchen isn't answering" with a retry button. |

## Backend structure (Spring Boot 4, Java 21)

The original domain classes stay the core: `OrderItem` → `Product` → `Pizza`/`SignaturePizza`, `Drink`, `GarlicKnots`, plus the new `Coffee`. Services: `MenuService`, `PizzaService`, `OrderService` (pricing), `TaxService`, `CheckoutService` (idempotent save), `ReceiptService`, `OrderHistoryService`. `ai/AiServiceClient` and `ai/AiSuggestionValidator` handle the AI service. Configuration is the `TenzaProperties` record (`tenza.*`).

## Frontend structure (React 19, TypeScript, Vite)

- `api/` typed client, DTO types and the `useApi` hook (cancels stale requests, keeps old data while loading).
- `menu.tsx` loads `/api/menu` once; `store.tsx` holds the cart and checkout state.
- `content.ts` holds words and photo credits only, no prices.
- `motion.tsx`, `atmos.tsx` and `styles.css` are the approved design's motion, rain and styles. Framer Motion animates the assistant's answers.
