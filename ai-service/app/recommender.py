"""Rule-based recommender: searches real menu combinations and scores them with computed nutrition."""
from __future__ import annotations

from typing import Iterable

from .catalog import Catalog
from .menu import Menu
from .models import Changes, Goal, Nutrients, PizzaConfig, Recommendation, RecommendationRequest, ToppingPick
from .nutrition import analyze

# Never auto-added (strong flavours); customers can still choose them
NOT_AUTO_ADDED = {"Anchovies", "Pineapple", "Berbere", "Rosemary", "Basil"}
LIMITS = {"MEAT": 2, "CHEESE": 2, "PLANT_PROTEIN": 3}
MAX_TOPPINGS = 10
MIN_TOPPINGS = 3
MAX_EXTRAS = 2
MAX_REMOVALS = 2
# Near-duplicates: never add one when the other is already on the pizza
SAME_THING = [{"Tomatoes", "Cherry Tomatoes"}, {"Onions", "Red Onions"}]
# What makes each signature itself; variations keep these
SIGNATURE_CORE = {
    "TIBS_SUPREME": {"Seasoned Beef", "Berbere", "Red Onions"},
    "TSOM_GARDEN": {"Seasoned Tofu", "Lentils", "Chickpeas"},
}
GOAL_LABEL = {
    Goal.HIGH_PROTEIN: "more protein", Goal.HIGH_FIBER: "more fiber", Goal.LOWER_CALORIE: "fewer calories",
    Goal.PLANT_BASED: "plant-based", Goal.VEGAN: "vegan", Goal.BALANCED: "balanced",
    Goal.PROTEIN_MODERATE_CALORIE: "more protein per calorie",
}


class Recommender:
    def __init__(self, menu: Menu, catalog: Catalog):
        self.menu = menu
        self.catalog = catalog
        self._cache: dict[str, tuple] = {}

    # ---------- evaluation ----------
    def evaluate(self, pizza: PizzaConfig):
        key = pizza.model_dump_json()
        if key not in self._cache:
            self._cache[key] = analyze(pizza, self.catalog)
        return self._cache[key]

    def allowed(self, pizza: PizzaConfig, req: RecommendationRequest) -> bool:
        report = self.evaluate(pizza)
        avoid = {a.strip().lower() for a in req.avoidIngredients}
        if any(t.name.lower() in avoid for t in pizza.toppings) or pizza.crust.lower() in avoid:
            return False
        if Goal.VEGAN in req.goals and not report.dietary.vegan:
            return False
        if Goal.PLANT_BASED in req.goals and not report.dietary.vegetarian:
            return False
        return True

    def score(self, pizza: PizzaConfig, req: RecommendationRequest) -> float:
        n = self.evaluate(pizza).perServing
        s = 0.0
        for g in req.goals:
            if g == Goal.HIGH_PROTEIN:
                s += n.protein_g / 4
            elif g == Goal.HIGH_FIBER:
                s += n.fiber_g / 1.2
            elif g == Goal.LOWER_CALORIE:
                s -= n.kcal / 40
            elif g == Goal.PROTEIN_MODERATE_CALORIE:
                s += (n.protein_g * 4 / max(n.kcal, 1)) * 30 - max(0, n.kcal - 230) / 25
            elif g == Goal.BALANCED:
                s += balance_score(n)
            elif g in (Goal.VEGAN, Goal.PLANT_BASED):
                s += n.fiber_g / 4  # among plant options, gently prefer fiber
        if req.maxCaloriesPerSlice and n.kcal > req.maxCaloriesPerSlice:
            s -= (n.kcal - req.maxCaloriesPerSlice) / 10
        if req.minProteinPerSlice and n.protein_g < req.minProteinPerSlice:
            s -= (req.minProteinPerSlice - n.protein_g) / 2
        if req.minFiberPerSlice and n.fiber_g < req.minFiberPerSlice:
            s -= (req.minFiberPerSlice - n.fiber_g) * 2
        s -= max(0, n.sodium_mg - 650) / 250  # gentle sodium guard on every goal
        return s

    def meets_limits(self, pizza: PizzaConfig, req: RecommendationRequest) -> bool:
        n = self.evaluate(pizza).perServing
        return not ((req.maxCaloriesPerSlice and n.kcal > req.maxCaloriesPerSlice)
                    or (req.minProteinPerSlice and n.protein_g < req.minProteinPerSlice)
                    or (req.minFiberPerSlice and n.fiber_g < req.minFiberPerSlice))

    # ---------- search ----------
    def neighbours(self, pizza: PizzaConfig, req: RecommendationRequest, start: PizzaConfig) -> Iterable[PizzaConfig]:
        names = [t.name for t in pizza.toppings]
        protected = SIGNATURE_CORE.get(start.signatureType or "", set())
        vegan_lock = start.signatureType == "TSOM_GARDEN"  # Tsom Garden variations stay vegan
        counts: dict[str, int] = {}
        for n in names:
            counts[self.menu.toppings[n]] = counts.get(self.menu.toppings[n], 0) + 1
        has_meat, has_plant = counts.get("MEAT", 0) > 0, counts.get("PLANT_PROTEIN", 0) > 0
        if len(names) < MAX_TOPPINGS:
            for name, cat in self.menu.toppings.items():
                if name in names or name in NOT_AUTO_ADDED or counts.get(cat, 0) >= LIMITS.get(cat, 99):
                    continue
                if any(name in group and group & set(names) for group in SAME_THING):
                    continue
                # Keep styles coherent: don't pile meat onto a plant-protein pizza or vice versa
                if (cat == "MEAT" and has_plant) or (cat == "PLANT_PROTEIN" and has_meat):
                    continue
                if vegan_lock and not self.catalog.get("topping", name)["vegan"]:
                    continue
                yield pizza.model_copy(update={"toppings": pizza.toppings + [ToppingPick(name=name)]})
        extras = sum(1 for t in pizza.toppings if t.extra)
        for i, t in enumerate(pizza.toppings):
            if t.name not in protected and len(names) > MIN_TOPPINGS:
                yield pizza.model_copy(update={"toppings": pizza.toppings[:i] + pizza.toppings[i + 1:]})
            if self.menu.toppings[t.name] in ("PLANT_PROTEIN", "MEAT") and not t.extra and extras < MAX_EXTRAS:
                flipped = list(pizza.toppings)
                flipped[i] = ToppingPick(name=t.name, extra=True)
                yield pizza.model_copy(update={"toppings": flipped})
        for crust in self.menu.crusts:
            if crust != pizza.crust:
                yield pizza.model_copy(update={"crust": crust})

    def improve(self, start: PizzaConfig, req: RecommendationRequest, steps: int = 6) -> PizzaConfig:
        current = start
        start_names = {t.name for t in start.toppings}
        # Tsom Garden is vegan by definition: no topping, crust or sauce change may break that
        vegan_lock = start.signatureType == "TSOM_GARDEN"
        best = self.score(current, req) if self.allowed(current, req) else float("-inf")
        for _ in range(steps):
            options = [(self.score(p, req), p) for p in self.neighbours(current, req, start)
                       if self.allowed(p, req) and len(start_names - {t.name for t in p.toppings}) <= MAX_REMOVALS
                       and (not vegan_lock or self.evaluate(p).dietary.vegan)]
            if not options:
                break
            top_score, top = max(options, key=lambda x: x[0])
            if top_score <= best + 0.05:
                break
            current, best = top, top_score
        return current

    # ---------- public ----------
    def recommend(self, req: RecommendationRequest, limit: int = 3) -> list[Recommendation]:
        size = req.size or (req.basePizza.size if req.basePizza else "MEDIUM")
        sigs = {t: self.menu.signature_pizza(t, size) for t in self.menu.signatures}
        pool: list[tuple[str, str, PizzaConfig, PizzaConfig | None, str | None]] = []

        for sig_type, pizza in sigs.items():
            if self.allowed(pizza, req):
                pool.append(("signature", self.menu.signatures[sig_type]["name"], pizza, None, None))

        bases = []
        if req.basePizza and self.menu.is_valid(req.basePizza):
            bases.append((req.basePizza, "your pizza"))
        bases += [(p, self.menu.signatures[t]["name"]) for t, p in sigs.items()]
        for base, label in bases:
            improved = self.improve(base, req)
            if improved != base and self.allowed(improved, req):
                title = f"{label[0].upper() + label[1:]}, tuned for {self._goal_text(req)}"
                kind = "variation"
                pool.append((kind, title, improved, base, label))

        # A from-scratch build on whole wheat, seeded from the plant proteins or lean meat
        seed_toppings = ["Spinach", "Mushrooms", "Bell Peppers"]
        seed = PizzaConfig(size=size, crust="WHOLE_WHEAT" if "WHOLE_WHEAT" in self.menu.crusts else self.menu.crusts[0],
                           sauces=["MARINARA"] if "MARINARA" in self.menu.sauces else [],
                           toppings=[ToppingPick(name=n) for n in seed_toppings if n in self.menu.toppings])
        custom = self.improve(seed, req, steps=8)
        if self.allowed(custom, req):
            pool.append(("custom", f"Built for {self._goal_text(req)}", custom, None, None))

        ranked = sorted(pool, key=lambda x: (self.meets_limits(x[2], req), self.score(x[2], req)), reverse=True)
        seen, out = set(), []
        for kind, title, pizza, base, label in ranked:
            sig = (pizza.crust, tuple(sorted((t.name, t.extra) for t in pizza.toppings)), tuple(pizza.sauces))
            if sig in seen:
                continue
            seen.add(sig)
            out.append(self._build(kind, title, pizza, base, label, req))
            if len(out) == limit:
                break
        return out

    def _goal_text(self, req: RecommendationRequest) -> str:
        labels = [GOAL_LABEL[g] for g in req.goals]
        return labels[0] if len(labels) == 1 else ", ".join(labels[:-1]) + " and " + labels[-1]

    def _build(self, kind, title, pizza, base, label, req) -> Recommendation:
        report = self.evaluate(pizza)
        changes = Changes()
        delta = None
        if base is not None:
            before = {t.name: t.extra for t in base.toppings}
            after = {t.name: t.extra for t in pizza.toppings}
            changes = Changes(
                added=[n for n in after if n not in before],
                removed=[n for n in before if n not in after],
                extra=[n for n in after if after[n] and not before.get(n, False)],
                crust={"from": base.crust, "to": pizza.crust} if base.crust != pizza.crust else None)
            b = self.evaluate(base).perServing
            delta = Nutrients(**{k: round(getattr(report.perServing, k) - getattr(b, k), 1) for k in Nutrients.model_fields})
        matched = [g for g in req.goals if goal_met(g, report)]
        return Recommendation(title=title, kind=kind, pizza=pizza, perServing=report.perServing, whole=report.whole,
                              dietary=report.dietary, changes=changes, comparedTo=label if base is not None else None,
                              deltaPerServing=delta, matchedGoals=matched,
                              explanation=explain(title, report, changes, label, delta, matched))


def balance_score(n: Nutrients) -> float:
    if n.kcal <= 0:
        return 0
    p, f, c = n.protein_g * 4 / n.kcal * 100, n.fat_g * 9 / n.kcal * 100, n.carbs_g * 4 / n.kcal * 100
    return -(abs(p - 22) + abs(f - 30) + abs(c - 48)) / 6 + n.fiber_g / 2


def goal_met(goal: Goal, report) -> bool:
    n = report.perServing
    return {
        Goal.HIGH_PROTEIN: n.protein_g >= 12,
        Goal.HIGH_FIBER: n.fiber_g >= 4,
        Goal.LOWER_CALORIE: n.kcal <= 180,
        Goal.PLANT_BASED: report.dietary.vegetarian,
        Goal.VEGAN: report.dietary.vegan,
        Goal.BALANCED: balance_score(n) > -2,
        Goal.PROTEIN_MODERATE_CALORIE: n.protein_g * 4 / max(n.kcal, 1) >= 0.25 and n.kcal <= 230,
    }[goal]


def fmt(x: float, unit: str) -> str:
    return f"{x:g} {unit}" if unit != "kcal" else f"{x:g} kcal"


def explain(title, report, changes: Changes, label, delta: Nutrients | None, matched) -> str:
    n = report.perServing
    parts = [f"Per slice: {n.kcal:g} kcal, {n.protein_g:g} g protein, {n.fiber_g:g} g fiber, {n.sodium_mg:g} mg sodium."]
    if label and delta is not None:
        what = []
        if changes.added:
            what.append("adds " + ", ".join(changes.added))
        if changes.extra:
            what.append("doubles " + ", ".join(changes.extra))
        if changes.removed:
            what.append("leaves off " + ", ".join(changes.removed))
        if changes.crust:
            what.append(f"switches to {changes.crust['to'].replace('_', ' ').lower()} crust")
        if what:
            parts.append(f"Compared with {label}, it " + "; ".join(what) + ".")
        parts.append(f"That changes each slice by {delta.protein_g:+g} g protein, {delta.fiber_g:+g} g fiber and {delta.kcal:+g} kcal.")
    if report.dietary.vegan:
        parts.append("Every ingredient is plant-based (vegan).")
    if matched:
        parts.append("Meets: " + ", ".join(GOAL_LABEL[g] for g in matched) + ".")
    return " ".join(parts)
