# API

Base path `/api`. Interactive docs: Swagger UI at `http://localhost:8080/swagger-ui.html` (OpenAPI JSON at `/v3/api-docs`). Prices are JSON numbers with two decimals; tax rates have four.

## Menu

| Method | Path | Returns |
|---|---|---|
| GET | `/menu` | Everything the website needs in one call: sizes, crusts, sauces, sides, toppings by size (with category and prices), signatures (recipe and `pricesBySize`), drinks, garlic knots, coffee and the tax rate. |
| GET | `/pizzas/signature`, `/pizzas/sizes`, `/pizzas/crusts`, `/pizzas/sauces`, `/pizzas/sides`, `/pizzas/toppings?size=` | The same pieces separately (original endpoints). |
| GET | `/drinks/sizes`, `/drinks/flavors`, `/garlic-knots`, `/coffee` | Sides. |
| POST | `/pizzas/quote` | Price and receipt text for one `PizzaRequest`. |

## Orders

`OrderRequest`:

```json
{
  "pizzas": [{ "signatureType": "TSOM_GARDEN", "size": "MEDIUM", "crust": "WHOLE_WHEAT",
               "toppings": [{ "name": "Lentils", "extra": true }], "sauces": ["OLIVE_OIL"],
               "sides": [], "stuffedCrust": false }],
  "drinks": [{ "size": "LARGE", "flavor": "SPRITE" }],
  "garlicKnots": [{ "quantity": 6 }],
  "coffees": [{ "cups": 2 }]
}
```

`coffees` is optional, so older clients keep working. Each entry is 1–20 cups.

| Method | Path | Notes |
|---|---|---|
| POST | `/orders/calculate` | Lines plus `subtotal`, `taxRate`, `taxAmount`, `totalPrice`. Saves nothing. |
| POST | `/orders/checkout` | Saves the order. Send an `Idempotency-Key` header (8–64 chars of `A-Z a-z 0-9 _ -`): repeating a key returns the original order with `"message": "Order already placed."` instead of creating a second one. |
| GET | `/orders`, `/orders/{id}` | Order history with tax fields. |
| GET | `/receipts/{id}` | Plain-text receipt with SUBTOTAL, SALES TAX and TOTAL lines. |
| GET | `/receipts/{id}/download` | Same, as `TENZA-Order-{id}.txt`. |

Tax is `round_half_up(subtotal × rate, 2)`, calculated once on the whole order. The rate comes from `TENZA_TAX_RATE` (default 0.1030, Bellevue, WA).

## TENZA Intelligence (forwarded to the AI service)

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/ai/nutrition` | a `PizzaRequest` | Whole-pizza and per-slice values for 8 nutrients, ingredient breakdown with FDC IDs, dietary flags, plus the backend `quote`. |
| POST | `/ai/recommendations` | `{ "goals": ["VEGAN","HIGH_FIBER"], "maxCaloriesPerSlice"?, "minProteinPerSlice"?, "minFiberPerSlice"?, "avoidIngredients"?, "basePizza"?, "size"? }` | Goals: `HIGH_PROTEIN`, `HIGH_FIBER`, `LOWER_CALORIE`, `PLANT_BASED`, `VEGAN`, `BALANCED`, `PROTEIN_MODERATE_CALORIE`. Each recommendation carries a backend `quote`. |
| POST | `/ai/chat` | `{ "message": "...", "currentPizza"?, "history"? }` | `answer`, `intent`, `suggestions` (validated, quoted), `comparison`, `source` (`llm` or `rules`). |
| GET | `/ai/status` | | AI service health and whether the LLM is available. |

## Errors

Validation errors list each bad field:

```json
{ "timestamp": "...", "status": 400, "error": "Validation Failed",
  "errors": { "coffees[0].cups": "must be less than or equal to 20" } }
```

Other errors carry a `message`, for example `{ "status": 400, "error": "Bad Request", "message": "Cannot checkout an empty order." }`.

400 invalid input, 404 unknown order, 503 when the AI service can't be reached.
