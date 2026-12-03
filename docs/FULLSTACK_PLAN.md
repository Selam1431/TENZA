# TENZA full-stack build: plan and decisions

This is a handoff note for the next working session. Nothing in it has been implemented yet.

## Hard boundaries

- **Never touch the CLI.** That means root `src/`, root `pom.xml`, `receipts/`, `.mvn/` and `target/`. No edits, moves, renames or refactors.
- Work only in `backend/`, plus the new `frontend/`, `ai-service/` and `docs/` folders, and the root compose and env files.
- Git: create the local branch `feature/full-stack` from `feature/cli-interface`. Commit in stages. **Never push, merge or rewrite history** without asking first.
- `backend/`, `compose.yaml` and `compose.dev.yaml` are currently untracked. The first commit adds them unchanged, so every later change is reviewable.
- Never read or commit `.env`. Create `.env.example` instead.

## Decisions confirmed by Selamawit (Dec 1, 2026)

| Topic | Decision |
|---|---|
| Sales tax | Bellevue, WA, **10.30%** (WA DOR location code 1704, Q4 2026: 6.5% state + 3.8% local). `TENZA_TAX_RATE=0.1030`, configurable through the environment. |
| Ethiopian coffee | **$3.50 a cup**, single size. Price configurable (`TENZA_COFFEE_PRICE`). |
| LLM | **Ollama, running locally.** The provider stays swappable through `AI_LLM_PROVIDER`. Confirm the exact model and its download size with her before pulling it. A deterministic fallback runs whenever the LLM is down. |
| Photos | Real Unsplash photos only. Her three attached images looked AI-generated and were replaced (see the table below). |

## Defaults proposed, not yet objected to

- Tofu, lentils and chickpeas form a new `PLANT_PROTEIN` category, priced at the cheese tier: $0.75 / $1.50 / $2.25, extra +$0.30 / $0.60 / $0.90. That makes a medium Tsom Garden $16.50.
- `WHOLE_WHEAT` crust: no upcharge, consistent with the other crusts.
- Stuffed crust, sauces and sides stay free, matching the current backend.

## Recipes

- **Tibs Supreme:** Seasoned Beef (Ethiopian-style), Mozzarella, Red Onions, Bell Peppers, Rosemary, Berbere, Marinara sauce.
- **Tsom Garden (vegan by default):** Seasoned Tofu, Lentils, Chickpeas, Spinach, Mushrooms, Red Onions, Bell Peppers, Cherry Tomatoes, Basil, Olive Oil base. New catalog entries needed: Seasoned Tofu, Lentils, Chickpeas, Cherry Tomatoes.

## What already exists and gets reused

- Domain: `OrderItem` (interface), `Product` (abstract), `Pizza`, `SignaturePizza`, `Topping` with its `Category` enum, `Drink`, `GarlicKnots`, `Order`.
- Endpoints: `/api/pizzas/{signature, sizes, crusts, sauces, sides, toppings?size=}`, `/api/drinks/{sizes, flavors}`, `/api/garlic-knots`, `/api/orders/{calculate, checkout}`, `GET /api/orders`, `GET /api/orders/{id}`, `/api/receipts/{id}` and `/{id}/download`.
- Persistence: `orders` and `order_items` (`OrderEntity` and `OrderItemEntity`). The schema is currently managed by `ddl-auto=update`.
- `GlobalExceptionHandler`, `OpenApiConfig`, Postgres 17 and pgAdmin in compose, Compose Watch in `compose.dev.yaml`.

## Stages

1. **Backend**
   - Flyway: V1 is a baseline that exactly matches the existing tables. V2 adds `subtotal`, `tax_rate`, `tax_amount` and `idempotency_key`, and backfills old orders with subtotal = total and tax = 0. Then switch to `ddl-auto=validate`.
   - Tax via `@ConfigurationProperties`, using `BigDecimal` rounded HALF_UP to 2 decimals.
   - DTOs, receipts and order history gain subtotal, tax and total.
   - `Coffee` extends `Product`, with `CoffeeRequest` and `GET /api/coffee`.
   - New toppings, the `WHOLE_WHEAT` crust and the Tsom recipe.
   - CORS, an `Idempotency-Key` header to block duplicate checkouts, and `show-sql` turned off.
   - Nutrition endpoints that forward to the AI service with a timeout and a fallback. Every AI-suggested pizza is re-validated by `OrderService`.
   - Tests: unit tests plus persistence and web tests.
2. **AI service** (`ai-service/`: FastAPI, Pydantic, pytest)
   - An ingredient catalog of USDA FoodData Central values (FDC ID, value per 100 g, portion grams per pizza size).
   - Computes calories, protein, fiber, carbohydrates, fat, saturated fat, sugar and sodium for the whole pizza and per slice.
   - A recommender that only works over the live menu fetched from Spring Boot.
   - LLM adapters: `ollama`, `anthropic` and `none`. The LLM only parses intent and writes explanations around the computed numbers.
3. **Frontend** (`frontend/`: Vite, React, TypeScript)
   - Port the approved design from `design/approved-prototype/` unchanged.
   - A typed API client, with no hard-coded prices.
   - Loading, error and empty states.
   - Live nutrition in the builder, and "apply recommendation" to the builder or cart.
   - The coffee section. The Inside line: "Life isn't always perfectly round. Neither is handmade pizza. That's what makes both beautiful."
   - Rewrite atmospheric copy so it doesn't read as real facts (operating hours, "since four").
4. **Docker**
   - Frontend on nginx, forwarding `/api` to the backend.
   - The database and AI service are only reachable inside Docker's network; pgAdmin stays on `127.0.0.1:5050`.
   - Health checks, Compose Watch for the dev setup, `.env.example`, and `.dockerignore` files.
   - Ollama is reached at `host.docker.internal:11434`.
5. **Documentation and verification:** README, `docs/` (architecture, API, AI, data sources, database, Docker, testing, limitations). Run every test suite and `docker compose up`, and report anything that couldn't be verified.

## Blocker at handoff

Package downloads (Maven Central, npm, PyPI) were blocked in both the cloud workspace and the desktop sandbox. Selamawit is enabling package-manager access under claude.ai Settings → Capabilities. Continue in a new chat once it's on.

## Photos

The approved prototype is in `design/approved-prototype/`. All photos are free-license Unsplash images (Unsplash License).

| File | Use | Unsplash ID | Photographer | Note |
|---|---|---|---|---|
| tibs-supreme.jpg | Tibs Supreme | ywl4D-Qdtu8 | Nathan Wong | Reference photo |
| tsom-garden.jpg | Tsom Garden | s8N_cT7jJqE | Aditya Sethia | Reference photo; the cubes are likely paneer, so label it |
| garlic-knots.jpg | Garlic knots | CTec86U7rPM | Tejash Shah | |
| inside-dough.jpg | Inside / Our Story | 4yzEtTQLdL4 | Arturrro | |
| M.jpg | Ethiopian coffee (jebena, small cups, warm light) | v-NdnkoKEQs | Amanuel Kebede | |
| A, C, D, E, F, G, N, P, Q, R .jpg | Existing approved sections | see `src/data.ts` PHOTOS | | |
