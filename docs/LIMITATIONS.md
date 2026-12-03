# Known limitations

- **Nutrition is estimated.** USDA stand-ins and fixed portions, not lab analysis of TENZA's recipes. Not medical advice.
- **Allergens.** Dietary flags describe typical ingredients. Shared kitchens and recipes vary, so the app never says a dish is safe for an allergy.
- **LLM not verified end-to-end.** The Ollama adapter is tested against a mocked Ollama API and the rule-based fallback is tested for real, but no actual model was run during development. Small local models can misread questions; when they do, the menu check and number guard limit the damage.
- **Sales tax** is one configurable rate (Bellevue, WA, 10.30% as of Q4 2026). Rates change quarterly; update `TENZA_TAX_RATE`. Tax is applied to the whole order, with no exemptions.
- **No payments or accounts.** Checkout records the order and prints a receipt. Order history shows every order in the database, not "my" orders.
- **Photos** of the signature pizzas and garlic knots are reference photos of other kitchens' food, labelled as such. The Tsom Garden photo appears to show cheese; the caption says ours has none. That photo is also low-resolution (750 px) and looks soft as a full-width hero.
- **The restaurant isn't real.** Hours, location and atmosphere copy are presented as a student project.
- **Fonts** load from Google Fonts; offline, the site falls back to system fonts.
