"""Ingredient catalog: menu item -> USDA foods and gram portions, plus dietary flags."""
from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from .models import Nutrients

DATA = Path(__file__).parent / "data"


class Catalog:
    def __init__(self) -> None:
        self.foods = json.loads((DATA / "usda_foods.json").read_text())
        doc = json.loads((DATA / "ingredients.json").read_text())
        self.about = doc["_about"]
        self.items: dict = doc["items"]
        self.slices: dict[str, int] = self.about["slices"]
        missing = [c["fdcId"] for it in self.items.values() for c in it["components"] if str(c["fdcId"]) not in self.foods]
        if missing:
            raise ValueError(f"Catalog references unknown USDA foods: {missing}")

    def key(self, kind: str, name: str) -> str:
        return f"{kind}:{name}"

    def has(self, kind: str, name: str) -> bool:
        return self.key(kind, name) in self.items

    def get(self, kind: str, name: str) -> dict:
        return self.items[self.key(kind, name)]

    def topping_names(self) -> list[str]:
        return [k.split(":", 1)[1] for k, v in self.items.items() if v["kind"] == "topping"]

    def nutrients_for(self, kind: str, name: str, factor: float = 1.0) -> tuple[Nutrients, float, list[dict]]:
        """Nutrients for one menu item at a MEDIUM portion multiplied by factor."""
        item = self.get(kind, name)
        total = Nutrients()
        grams = 0.0
        sources = []
        for comp in item["components"]:
            food = self.foods[str(comp["fdcId"])]
            g = comp["grams"] * factor
            total = total.plus(Nutrients(**food["per100g"]), g / 100.0)
            grams += g
            sources.append({"fdcId": food["fdcId"], "description": food["description"], "grams": round(g, 1),
                            **({"notMeasured": food["notMeasured"]} if "notMeasured" in food else {})})
        return total, grams, sources


@lru_cache
def get_catalog() -> Catalog:
    return Catalog()
