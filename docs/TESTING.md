# Testing

| Part | Command | Count | Covers |
|---|---|---|---|
| Backend | `cd backend && ./mvnw test` | 49 | Recipes and prices, coffee, tax rounding, order pricing, checkout and idempotent replays, validation errors, `/api/menu`, Flyway on a fresh and a legacy database, AI proxy and suggestion validation. |
| AI service | `cd ai-service && pip install -r requirements-dev.txt && pytest` | 49 | Nutrition math checked against hand calculations from the USDA file, size scaling, vegan flags, catalog integrity, recommender rules, intent parsing, the LLM number guard, Ollama via a mocked transport, fallback, API validation, 503 when the backend is down. |
| Frontend | `cd frontend && npm test` | 22 | API client errors and headers, order-request building, backend line prices, menu helpers, checkout totals, one request per double-click, same key on retry, builder shows the backend quote, offline states. |

Backend integration tests start PostgreSQL with Testcontainers, so Docker must be running; without Docker they are skipped.

`npm run typecheck` and `npm run build` check the frontend types and production build.

## End-to-end checks done during development

With the full Docker stack running: menu through nginx, a checkout sent twice with one key (one order saved), receipt download, Flyway on a fresh database, every container healthy, and a browser run (Playwright) that asks the assistant, adds its suggestion, checks out and opens the receipt.
