"""Fetches the live menu from Spring Boot, so recommendations only use real menu items."""
from __future__ import annotations

import time
from dataclasses import dataclass, field

import httpx

from .catalog import Catalog
from .models import PizzaConfig, ToppingPick


class MenuUnavailable(RuntimeError):
    pass


@dataclass
class Menu:
    crusts: list[str]
    sauces: list[str]
    sides: list[str]
    toppings: dict[str, str]                      # name -> category (MEAT, CHEESE, REGULAR, PLANT_PROTEIN)
    signatures: dict[str, dict] = field(default_factory=dict)

    @classmethod
    def from_api(cls, data: dict, catalog: Catalog) -> "Menu":
        # Keep only items the nutrition catalog can analyze, so no recommendation is unexplainable
        toppings = {t["name"]: t["category"] for t in data["toppingsBySize"]["MEDIUM"] if catalog.has("topping", t["name"])}
        sigs = {}
        for s in data.get("signatures", []):
            sauces = [x.upper().replace(" ", "_") for x in s["sauces"]]
            sigs[s["type"]] = {"name": s["name"], "toppings": s["toppings"], "sauces": sauces, "crust": s["crust"]}
        return cls(
            crusts=[c["name"] for c in data["crusts"] if catalog.has("crust", c["name"])],
            sauces=[c["name"] for c in data["sauces"] if catalog.has("sauce", c["name"])],
            sides=[c["name"] for c in data["sides"] if catalog.has("side", c["name"])],
            toppings=toppings, signatures=sigs)

    def signature_pizza(self, sig_type: str, size: str = "MEDIUM") -> PizzaConfig:
        s = self.signatures[sig_type]
        return PizzaConfig(signatureType=sig_type, size=size, crust=s["crust"],
                           toppings=[ToppingPick(name=n) for n in s["toppings"]], sauces=s["sauces"], sides=[])

    def is_valid(self, pizza: PizzaConfig) -> bool:
        names = [t.name for t in pizza.toppings]
        return (pizza.crust in self.crusts and all(s in self.sauces for s in pizza.sauces)
                and all(s in self.sides for s in pizza.sides) and all(n in self.toppings for n in names)
                and len(set(n.lower() for n in names)) == len(names))


class MenuClient:
    def __init__(self, base_url: str, catalog: Catalog, cache_seconds: int = 60, transport: httpx.BaseTransport | None = None):
        self.base_url = base_url.rstrip("/")
        self.catalog = catalog
        self.cache_seconds = cache_seconds
        self.transport = transport
        self._menu: Menu | None = None
        self._fetched = 0.0

    def get(self) -> Menu:
        if self._menu and time.monotonic() - self._fetched < self.cache_seconds:
            return self._menu
        try:
            with httpx.Client(timeout=5.0, transport=self.transport) as client:
                response = client.get(f"{self.base_url}/api/menu")
                response.raise_for_status()
                self._menu = Menu.from_api(response.json(), self.catalog)
                self._fetched = time.monotonic()
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            if self._menu is None:
                raise MenuUnavailable("The TENZA menu could not be loaded from the backend") from exc
            # Serve the last good menu if the backend blips; prices are re-checked by Spring anyway
        return self._menu
