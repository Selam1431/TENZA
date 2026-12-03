# TENZA Intelligence (ai-service)

A FastAPI service with three jobs: calculate nutrition, recommend pizzas for a goal, and answer questions. It is only reachable from the backend.

## Nutrition (`app/nutrition.py`)

1. Each menu item maps to one or more USDA foods and a portion in grams for a 12-inch pizza (`app/data/ingredients.json`).
2. Portions scale by pizza area: PERSONAL 8″ × 0.44, MEDIUM 12″ × 1, LARGE 16″ × 1.78. "Extra" doubles a topping.
3. Values per 100 g come from `app/data/usda_foods.json` (see [DATA_SOURCES.md](DATA_SOURCES.md)).
4. Totals are reported for the whole pizza and per slice (PERSONAL 4, MEDIUM 8, LARGE 12 slices), with the serving described, e.g. "1 slice (1/8 of a 12-inch pizza), about 92 g".

Nutrients: calories, protein, carbohydrates, fat, saturated fat, fiber, sugars, sodium. Dietary flags (vegan, vegetarian, "usually contains") come from per-ingredient data, are labelled as typical, and are never an allergen guarantee.

## Recommendations (`app/recommender.py`)

A deterministic search, not an LLM. It starts from the signatures and a plain base, tries menu-legal changes (swap the crust, add, remove or double toppings), and scores each candidate for the chosen goals. Rules keep results sensible:

- Only toppings, crusts and sauces on the live menu.
- At most 2 removals and 2 extras; at least 3 toppings.
- Tibs Supreme keeps its beef, berbere and red onions; Tsom Garden keeps tofu, lentils and chickpeas and always stays vegan.
- No near-duplicates (e.g. Tomatoes plus Cherry Tomatoes), no meat mixed into plant-protein pizzas.
- Customer limits (max kcal, min protein or fiber, ingredients to avoid) are hard filters.

Each result has an explanation built from its own calculated numbers, and the backend re-validates and prices it.

## Assistant (`app/assistant.py`, `app/llm.py`)

1. **Understand.** If an LLM is available, it turns the question into a small JSON intent (`compare`, `build`, `modify`, `most_protein`, `nutrition`, `ingredient_info`, `safety`, `help`) with any pizzas, goals and ingredients named. Ingredient names are matched against the menu; anything unknown is dropped. If there is no LLM, or its output is unusable, regular-expression rules do the same job.
2. **Compute.** Code answers the intent with the nutrition calculator and recommender.
3. **Word.** The LLM may rephrase the computed draft. `numbers_are_grounded` rejects the rewrite if it contains any number (other than 0–3) that isn't in the computed facts, and the draft is used instead.

Safety questions (allergies, medical conditions) get a fixed answer that names typical allergens but never promises a dish is safe.

## LLM providers

| `AI_LLM_PROVIDER` | Model | Cost | Notes |
|---|---|---|---|
| `ollama` (default) | `llama3.2:3b` | Free, local | About 2 GB download; 4 GB+ free RAM. Install Ollama and run `ollama pull llama3.2:3b`. From Docker it's reached at `host.docker.internal:11434`. |
| `anthropic` | `claude-haiku-5-5` unless `AI_LLM_MODEL` names a Claude model | Paid per token | Needs `ANTHROPIC_API_KEY` in `.env`. Not used unless you choose it. |
| `none` | — | — | Rule-based only. |

The service checks whether the model is actually installed and caches the answer; `GET /health` and `/api/ai/status` report it.

## Endpoints

`GET /health`, `GET /v1/catalog` (every portion and FDC ID), `POST /v1/nutrition/analyze`, `POST /v1/recommendations`, `POST /v1/assistant/chat`. FastAPI docs at `/docs` inside the Docker network or when run locally.
