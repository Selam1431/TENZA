"""Deterministic nutrition math. The LLM never produces these numbers."""
from __future__ import annotations

from .catalog import Catalog
from .models import Dietary, IngredientLine, NutritionReport, Nutrients, PizzaConfig

SIZE_INCHES = {"PERSONAL": 8, "MEDIUM": 12, "LARGE": 16}
DISCLAIMER = ("Estimated from USDA FoodData Central values and TENZA's standard portions. Actual amounts vary by "
              "recipe and preparation. Not medical or allergen advice; ask the kitchen about allergies.")


class UnknownIngredient(ValueError):
    pass


def size_factor(size: str) -> float:
    return (SIZE_INCHES[size] / 12) ** 2


def analyze(pizza: PizzaConfig, catalog: Catalog) -> NutritionReport:
    factor = size_factor(pizza.size)
    lines: list[IngredientLine] = []

    def add(kind: str, name: str, multiplier: float = 1.0, label: str | None = None) -> None:
        if not catalog.has(kind, name):
            raise UnknownIngredient(f"Unknown {kind}: {name}")
        nutrients, grams, sources = catalog.nutrients_for(kind, name, factor * multiplier)
        item = catalog.get(kind, name)
        lines.append(IngredientLine(name=label or name, kind=kind, grams=round(grams, 1),
                                    nutrients=nutrients.rounded(), sources=sources, note=item.get("note")))

    add("crust", pizza.crust, label=f"{pizza.crust.replace('_', ' ').title()} crust")
    if pizza.stuffedCrust:
        add("extra", "STUFFED_CRUST", label="Stuffed crust cheese")
    for sauce in dict.fromkeys(pizza.sauces):
        add("sauce", sauce, label=sauce.replace("_", " ").title())
    for t in pizza.toppings:
        add("topping", t.name, 2.0 if t.extra else 1.0, label=t.name + (" (extra)" if t.extra else ""))
    for side in dict.fromkeys(pizza.sides):
        add("side", side, label=side.replace("_", " ").title() + " (side)")

    whole = Nutrients()
    for line in lines:
        whole = whole.plus(_raw(line, catalog, factor, pizza))
    total_grams = sum(line.grams for line in lines)
    slices = catalog.slices[pizza.size]
    per = whole.scaled(1 / slices)

    keys = _keys(pizza)
    items = [catalog.get(k, n) for k, n in keys]
    dietary = Dietary(
        vegan=all(i["vegan"] for i in items),
        vegetarian=all(i["vegetarian"] for i in items),
        contains=sorted({c for i in items for c in i["contains"]}),
    )
    return NutritionReport(
        pizza=pizza, size=pizza.size, slices=slices,
        servingDescription=f"1 slice (1/{slices} of a {SIZE_INCHES[pizza.size]}-inch pizza), about {round(total_grams / slices)} g",
        servingGrams=round(total_grams / slices, 1), totalGrams=round(total_grams, 1),
        whole=whole.rounded(), perServing=per.rounded(),
        proteinPer100Kcal=round(whole.protein_g / whole.kcal * 100, 1) if whole.kcal else 0.0,
        ingredients=lines, dietary=dietary,
        dataSource="USDA FoodData Central (SR Legacy, April 2018), per-ingredient FDC IDs listed under each ingredient",
        disclaimer=DISCLAIMER,
    )


def _keys(pizza: PizzaConfig) -> list[tuple[str, str]]:
    keys = [("crust", pizza.crust)]
    if pizza.stuffedCrust:
        keys.append(("extra", "STUFFED_CRUST"))
    keys += [("sauce", s) for s in pizza.sauces] + [("topping", t.name) for t in pizza.toppings] + [("side", s) for s in pizza.sides]
    return keys


def _raw(line: IngredientLine, catalog: Catalog, factor: float, pizza: PizzaConfig) -> Nutrients:
    """Unrounded nutrients for a line, so totals don't accumulate rounding error."""
    total = Nutrients()
    for src in line.sources:
        food = catalog.foods[str(src["fdcId"])]
        total = total.plus(Nutrients(**food["per100g"]), src["grams"] / 100.0)
    return total


def per_serving(pizza: PizzaConfig, catalog: Catalog) -> Nutrients:
    return analyze(pizza, catalog).perServing
