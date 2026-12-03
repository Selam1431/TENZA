"""TENZA Intelligence conversation and fast intent routing."""

from __future__ import annotations
from .response_guard import ResponseGuard

import difflib
import logging
import re
import time

from .catalog import Catalog
from .llm import LLMProvider, ParsedIntent
from .menu import Menu
from .models import (
    ChatRequest,
    ChatResponse,
    ComparisonRow,
    Goal,
    PizzaConfig,
    RecommendationRequest,
    ToppingPick
)
from .nutrition import DISCLAIMER, analyze
from .recommender import Recommender


log = logging.getLogger("tenza.assistant")


GLOSSARY = {
    "berbere": (
        "Berbere is the red spice blend at the heart of "
        "Ethiopian cooking: dried chili with fenugreek, "
        "ginger, garlic and korarima (Ethiopian cardamom). "
        "It goes on Tibs Supreme."
    ),

    "tibs": (
        "Tibs (ጥብስ) is Ethiopian seared meat, cooked fast "
        "in a hot pan with onion, peppers, rosemary and chili. "
        "Tibs Supreme carries those flavours on a pizza."
    ),

    "tsom": (
        "Tsom (ጾም) means fasting. On Ethiopian Orthodox "
        "fasting days people eat no meat, dairy or eggs, "
        "which is why Tsom Garden is fully plant-based, "
        "with tofu, lentils and chickpeas for protein."
    ),

    "tofu": (
        "Seasoned tofu is firm tofu made from soybeans: "
        "a plant protein on Tsom Garden. It contains soy."
    ),

    "lentil": (
        "Lentils are legumes with plenty of plant protein "
        "and fiber. They're on Tsom Garden."
    ),

    "chickpea": (
        "Chickpeas (garbanzo beans) add plant protein "
        "and fiber. They're on Tsom Garden."
    ),

    "whole wheat": (
        "The whole-wheat crust is made with whole-wheat "
        "flour, so it carries more fiber than the regular "
        "crust. It still contains gluten."
    ),

    "jebena": (
        "A jebena is the round clay pot used to brew "
        "and pour Ethiopian coffee at the table."
    ),

    "coffee": (
        "TENZA serves traditional Ethiopian coffee, "
        "poured from a clay jebena into small cups."
    ),

    "rosemary": (
        "Rosemary is the classic herb for tibs; "
        "in Amharic it's often called 'the leaf for tibs'."
    ),

    "cauliflower": (
        "The cauliflower crust is made with cauliflower, "
        "egg and cheese: lighter, but not vegan."
    )
}


SAFETY = (
    "I can tell you which of our ingredients usually contain "
    "common allergens, but I can't promise any dish is safe "
    "for an allergy or a medical condition: recipes vary "
    "and kitchens share equipment. Please talk to our staff, "
    "and to your doctor about medical diets."
)


SAFETY_PATTERN = (
    r"allerg|celiac|coeliac|gluten[- ]free|nut[- ]free|"
    r"pregnan|diabet|medical|medication|safe for|"
    r"intoleran|anaphylax|blood sugar"
)


GOAL_WORDS = {
    Goal.VEGAN: r"\bvegan\b",

    Goal.PLANT_BASED: (
        r"plant[- ]?based|vegetarian|fasting|tsom|"
        r"meatless|no meat"
    ),

    Goal.HIGH_FIBER: r"fib(er|re)",

    Goal.LOWER_CALORIE: (
        r"low(er)?[- ]?cal|fewer calories|"
        r"light(er)?|diet"
    ),

    Goal.BALANCED: r"balanced|healthy",

    Goal.HIGH_PROTEIN: r"protein"
}


class Assistant:

    def __init__(
            self,
            menu: Menu,
            catalog: Catalog,
            llm: LLMProvider
    ):

        self.menu = menu
        self.catalog = catalog
        self.llm = llm
        self.rec = Recommender(menu, catalog)

    # ---------- understanding ----------

    def understand(
            self,
            req: ChatRequest
    ) -> tuple[ParsedIntent, bool]:

        rule_intent = self._rules(req.message)

        # Safety questions never require LLM interpretation.
        if rule_intent.intent == "safety":

            log.info("Intent route=rules intent=safety")

            return rule_intent, False

        # Recognize straightforward questions without
        # spending time on an additional LLM request.
        if self._is_confident(req.message, rule_intent):

            log.info(
                "Intent route=rules intent=%s",
                rule_intent.intent
            )

            return rule_intent, False

        # Complex questions still use the real LLM.
        names = list(self.menu.toppings)

        parsed = self.llm.parse_intent(
            req.message,
            names,
            self.menu.crusts
        )

        if parsed is not None:

            log.info(
                "Intent route=llm intent=%s",
                parsed.intent
            )

            return self._clean(parsed), True

        log.info(
            "Intent route=fallback intent=%s",
            rule_intent.intent
        )

        return rule_intent, False

    def _is_confident(
            self,
            message: str,
            intent: ParsedIntent
    ) -> bool:

        m = message.lower().strip()

        # Longer or complicated requests need the LLM.
        if len(m.split()) > 25:
            return False

        if re.search(
                r"\b(but|except|unless|however|instead|"
                r"although|rather than|not|only|if|"
                r"without|avoid|exclude|no|never)\b",
                m
        ):
            return False

        # Ingredient changes require careful interpretation.
        if intent.add or intent.remove or intent.extra:
            return False

        if intent.crust:
            return False

        # Fast route for straightforward recommendations.
        if intent.intent == "build":

            if intent.pizzas:
                return False

            return bool(
                intent.goals
                and re.search(
                    r"\b(recommend|suggest|build|"
                    r"create|make|design|give me)\b",
                    m
                )
                and re.search(r"\bpizza\b", m)
                and not re.search(
                    r"\b(price|cost|budget|under|"
                    r"less than|more than|cheapest|"
                    r"without|allergy)\b|\d",
                    m
                )
            )

        # Fast route for simple signature pizza comparisons.
        if intent.intent == "compare":

            return (
                    len(intent.pizzas) == 2
                    and not re.search(
                r"\b(price|cost|budget|cheaper)\b",
                m
            )
            )

        # Fast route for known ingredient definitions.
        if intent.intent == "ingredient_info":

            return bool(
                re.search(
                    r"^(what is|what's|tell me about|"
                    r"explain)\b",
                    m
                )
                and any(key in m for key in GLOSSARY)
                and not re.search(
                    r"\b(and|or|protein|calories|"
                    r"fiber|price|cost)\b",
                    m
                )
            )

        # Fast route for simple nutrition questions.
        if intent.intent == "nutrition":

            return (
                    len(intent.pizzas) == 1
                    and bool(
                re.search(
                    r"nutrition|calories|protein|"
                    r"fiber|sodium|fat",
                    m
                )
            )
                    and not re.search(
                r"\b(price|cost|budget|whole pizza|"
                r"entire pizza|total)\b",
                m
            )
            )

        # Fast route for unrestricted protein comparisons.
        if intent.intent == "most_protein":

            return (
                    not intent.pizzas
                    and set(intent.goals).issubset(
                {Goal.HIGH_PROTEIN}
            )
            )

        return False

    def _clean(self, p: ParsedIntent) -> ParsedIntent:

        """Remove ingredients that do not exist on the menu."""

        def fix(items):

            return [
                match
                for match in (
                    self.match_topping(item)
                    for item in items
                )
                if match
            ]

        crust = (
            p.crust.upper()
            .replace(" ", "_")
            .replace("-", "_")
            if p.crust
            else None
        )

        return p.model_copy(
            update={
                "add": fix(p.add),
                "remove": fix(p.remove),
                "extra": fix(p.extra),
                "crust": (
                    crust
                    if crust in self.menu.crusts
                    else None
                )
            }
        )

    def match_topping(self, text: str) -> str | None:

        t = text.strip().lower().rstrip("s")

        for name in self.menu.toppings:

            n = name.lower().rstrip("s")

            if (
                    t == n
                    or t == n.replace("seasoned ", "")
                    or (len(t) > 3 and t in n)
            ):
                return name

        close = difflib.get_close_matches(
            text.strip().title(),
            list(self.menu.toppings),
            n=1,
            cutoff=0.8
        )

        return close[0] if close else None

    def _rules(self, message: str) -> ParsedIntent:

        m = message.lower()

        goals = [
            goal
            for goal, pattern in GOAL_WORDS.items()
            if re.search(pattern, m)
        ]

        if re.search(
                r"without (adding )?(too many|a lot of|many|extra) calories|"
                r"not too many calories|moderate calorie|"
                r"lean protein|protein per calorie",
                m
        ):

            goals = [
                        goal for goal in goals
                        if goal not in (
                    Goal.HIGH_PROTEIN,
                    Goal.LOWER_CALORIE
                )
                    ] + [Goal.PROTEIN_MODERATE_CALORIE]

        pizzas = []

        if "tibs" in m:
            pizzas.append("TIBS_SUPREME")

        if "tsom" in m or "garden" in m:
            pizzas.append("TSOM_GARDEN")

        if re.search(r"\b(my|this|current) pizza\b", m):
            pizzas.append("CURRENT")

        def grab(pattern: str) -> list[str]:

            found = []

            for chunk in re.findall(pattern, m):

                for part in re.split(r",| and ", chunk):

                    hit = self.match_topping(part)

                    if hit:
                        found.append(hit)

            return found

        extra = grab(
            r"(?:extra|double|more) ([a-z ,]+?)"
            r"(?:\?|\.|$| to | on | instead)"
        )

        add = grab(
            r"(?:add|with|plus) ([a-z ,]+?)"
            r"(?:\?|\.|$| to | on | instead)"
        )

        remove = grab(
            r"(?:remove|without|no|skip|hold the) "
            r"([a-z ,]+?)(?:\?|\.|$| to | on )"
        )

        crust = next(
            (
                c for c in self.menu.crusts
                if c.lower().replace("_", " ") in m
                   or c.lower().replace("_", "-") in m
            ),
            None
        )

        if re.search(SAFETY_PATTERN, m):

            intent = "safety"

        elif re.search(
                r"compare|vs\.?|versus|difference between",
                m
        ):

            intent = "compare"

        elif re.search(
                r"(which|what).*(most|highest|best).*protein",
                m
        ):

            intent = "most_protein"

        elif (
                (extra or add or remove or crust)
                and re.search(
            r"what happens|if i|swap|switch|change|"
            r"add|remove|extra|without",
            m
        )
        ):

            intent = "modify"

        elif re.search(
                r"\b(build|make|create|design|suggest|"
                r"recommend|give me)\b",
                m
        ):

            intent = "build"

        elif (
                pizzas
                and re.search(
            r"nutrition|calorie|protein|fiber|sodium|fat",
            m
        )
        ):

            intent = "nutrition"

        elif re.search(
                r"what is|what's|tell me about|meaning|explain",
                m
        ):

            intent = "ingredient_info"

        elif goals:

            intent = "build"

        else:

            intent = "help"

        return ParsedIntent(
            intent=intent,
            goals=goals,
            add=add,
            remove=remove,
            extra=extra,
            pizzas=pizzas,
            crust=crust,
            ingredient=None
        )

    # ---------- answering ----------

    def handle(self, req: ChatRequest) -> ChatResponse:

        start = time.perf_counter()

        intent, used_llm = self.understand(req)

        draft, facts, suggestions, comparison = (
            self._compute(intent, req)
        )

        introduction = ""

        if intent.intent == "build":
            introduction = "Here is what I recommend for you."

        elif intent.intent == "compare":
            introduction = "Let's compare your options."

        elif intent.intent == "nutrition":
            introduction = "Here is the nutrition breakdown."

        elif intent.intent == "modify":
            introduction = "Here is how those changes affect your pizza."

        elif intent.intent == "most_protein":
            introduction = "Here are your protein options."

        answer = ResponseGuard.build_response(
            draft=draft,
            suggestions=suggestions,
            comparisons=comparison,
            introduction=introduction
        )

        elapsed = time.perf_counter() - start

        log.info(
            "Assistant completed intent=%s "
            "source=rules llm_understanding=%s elapsed=%.2fs",
            intent.intent,
            used_llm,
            elapsed
        )

        return ChatResponse(
            answer=answer,
            intent=intent.intent,
            suggestions=suggestions,
            comparison=comparison,
            source="rules",
            llm={
                **self.llm.describe(),
                "usedForUnderstanding": used_llm
            },
            disclaimer=DISCLAIMER
        )

    def _pizza(
            self,
            key: str,
            req: ChatRequest,
            size: str = "MEDIUM"
    ) -> tuple[str, PizzaConfig] | None:

        if key == "CURRENT":

            if (
                    req.currentPizza
                    and self.menu.is_valid(req.currentPizza)
            ):

                return "Your pizza", req.currentPizza

            return None

        if key in self.menu.signatures:

            return (
                self.menu.signatures[key]["name"],
                self.menu.signature_pizza(key, size)
            )

        return None

    def _row(
            self,
            name: str,
            pizza: PizzaConfig
    ) -> ComparisonRow:

        report = analyze(pizza, self.catalog)

        return ComparisonRow(
            name=name,
            pizza=pizza,
            perServing=report.perServing,
            dietary=report.dietary
        )

    def _compute(self, p: ParsedIntent, req: ChatRequest):

        size = (
            req.currentPizza.size
            if req.currentPizza
            else "MEDIUM"
        )

        # Safety and allergens
        if p.intent == "safety":

            contains = {
                name: self.catalog.get(
                    "topping", name
                )["contains"]

                for name in self.menu.toppings

                if self.catalog.get(
                    "topping", name
                )["contains"]
            }

            return (
                SAFETY,
                {"ingredientsWithCommonAllergens": contains},
                [],
                []
            )

        # Ingredient information
        if p.intent == "ingredient_info":

            text = req.message.lower()

            for key, info in GLOSSARY.items():

                if key in text:

                    return info, {"topic": key}, [], []

            hit = next(
                (
                    self.match_topping(word)

                    for word in re.findall(
                    r"[a-z]+(?: [a-z]+)?",
                    text
                )

                    if self.match_topping(word)
                ),
                None
            )

            if hit:

                n, g, _ = self.catalog.nutrients_for(
                    "topping", hit
                )

                draft = (
                    f"{hit}: a standard portion on a "
                    f"12-inch pizza is {round(g)} g, "
                    f"about {round(n.kcal)} kcal, "
                    f"{round(n.protein_g, 1)} g protein "
                    f"and {round(n.fiber_g, 1)} g fiber."
                )

                facts = {
                    "ingredient": hit,
                    "grams": round(g),
                    "kcal": round(n.kcal),
                    "protein_g": round(n.protein_g, 1),
                    "fiber_g": round(n.fiber_g, 1)
                }

                return draft, facts, [], []

            return self._help(), {}, [], []

        # Pizza comparisons and nutrition
        if p.intent in (
                "most_protein",
                "compare",
                "nutrition"
        ):

            keys = p.pizzas or [
                "TIBS_SUPREME",
                "TSOM_GARDEN"
            ]

            if (
                    p.intent == "most_protein"
                    and req.currentPizza
                    and "CURRENT" not in keys
            ):

                keys = keys + ["CURRENT"]

            rows = [
                self._row(*pizza)

                for pizza in (
                    self._pizza(key, req, size)
                    for key in dict.fromkeys(keys)
                )

                if pizza
            ]

            if not rows:

                return self._help(), {}, [], []

            facts = {
                row.name: row.perServing.model_dump()
                for row in rows
            }

            if (
                    p.intent == "most_protein"
                    or (
                    p.intent == "compare"
                    and Goal.HIGH_PROTEIN in p.goals
            )
            ):

                rows.sort(
                    key=lambda row: row.perServing.protein_g,
                    reverse=True
                )

                top = rows[0]

                draft = (
                        f"{top.name} has the most protein: "
                        f"{top.perServing.protein_g:g} g a slice "
                        f"({top.perServing.kcal:g} kcal). "
                        + " ".join(
                    f"{row.name}: "
                    f"{row.perServing.protein_g:g} g."
                    for row in rows[1:]
                )
                )

                if (
                        len(rows) > 1
                        and "Tsom" in rows[1].name
                ):

                    draft += (
                        " For more plant protein, add extra "
                        "seasoned tofu or lentils to Tsom Garden."
                    )

            else:

                draft = " ".join(

                    f"{row.name}: "
                    f"{row.perServing.kcal:g} kcal, "
                    f"{row.perServing.protein_g:g} g protein, "
                    f"{row.perServing.fiber_g:g} g fiber, "
                    f"{row.perServing.fat_g:g} g fat and "
                    f"{row.perServing.sodium_mg:g} mg sodium "
                    f"a slice"
                    f"{' (vegan)' if row.dietary.vegan else ''}."

                    for row in rows
                )

            return draft, facts, [], rows

        # Pizza modifications
        if p.intent == "modify":

            target_key = (
                    next(iter(p.pizzas), None)
                    or (
                        "CURRENT"
                        if req.currentPizza
                        else "TSOM_GARDEN"
                    )
            )

            base = (
                    self._pizza(target_key, req, size)
                    or self._pizza("TSOM_GARDEN", req, size)
            )

            if base is None:

                return self._help(), {}, [], []

            name, pizza = base

            tops = {
                topping.name: topping
                for topping in pizza.toppings
            }

            for removed in p.remove:

                tops.pop(removed, None)

            for added in p.add:

                tops.setdefault(
                    added,
                    ToppingPick(name=added)
                )

            for extra in p.extra:

                tops[extra] = ToppingPick(
                    name=extra,
                    extra=True
                )

            modified = pizza.model_copy(
                update={
                    "toppings": list(tops.values()),
                    "signatureType": pizza.signatureType,
                    "crust": p.crust or pizza.crust
                }
            )

            before = analyze(
                pizza, self.catalog
            ).perServing

            after = analyze(
                modified, self.catalog
            ).perServing

            differences = {

                key: round(
                    getattr(after, key)
                    - getattr(before, key),
                    1
                )

                for key in (
                    "kcal",
                    "protein_g",
                    "fiber_g",
                    "fat_g",
                    "sodium_mg"
                )
            }

            changes = ", ".join(

                [f"extra {e}" for e in p.extra]

                + [f"add {a}" for a in p.add]

                + [f"no {r}" for r in p.remove]

                + (
                    [
                        f"{p.crust.replace('_', ' ').lower()} "
                        f"crust"
                    ]
                    if p.crust
                    else []
                )
            )

            if not changes:

                return self._help(), {}, [], []

            draft = (
                f"With {changes} on {name}, each slice "
                f"goes from {before.kcal:g} to "
                f"{after.kcal:g} kcal "
                f"({differences['kcal']:+g}), "
                f"{before.protein_g:g} to "
                f"{after.protein_g:g} g protein "
                f"({differences['protein_g']:+g}) and "
                f"{before.fiber_g:g} to "
                f"{after.fiber_g:g} g fiber "
                f"({differences['fiber_g']:+g})."
            )

            suggestion = self.rec._build(
                "variation",
                f"{name} with {changes}",
                modified,
                pizza,
                name,
                RecommendationRequest(
                    goals=p.goals or [Goal.BALANCED]
                )
            )

            facts = {
                "before": before.model_dump(),
                "after": after.model_dump(),
                "change": differences
            }

            return draft, facts, [suggestion], []

        # Personalized pizza recommendations
        if p.intent == "build":

            goals = p.goals or [Goal.BALANCED]

            base = (
                req.currentPizza
                if (
                        req.currentPizza
                        and "CURRENT" in p.pizzas
                )
                else None
            )

            recommendations = self.rec.recommend(
                RecommendationRequest(
                    goals=goals,
                    basePizza=base,
                    size=size
                )
            )

            if not recommendations:

                return (
                    "I couldn't find a menu combination "
                    "that fits all of those goals.",
                    {},
                    [],
                    []
                )

            top = recommendations[0]

            draft = (
                f'Try "{top.title}". '
                f"{top.explanation}"
            )

            facts = {
                recommendation.title: {
                    **recommendation.perServing.model_dump(),
                    "vegan": recommendation.dietary.vegan
                }

                for recommendation in recommendations
            }

            return draft, facts, recommendations, []

        return self._help(), {}, [], []

    def _help(self) -> str:

        return (
            "I can compare Tibs Supreme and Tsom Garden, "
            "find the highest-protein option, build a pizza "
            "for a goal (more protein, more fiber, fewer "
            "calories, vegan or balanced), show what changes "
            "when you add or remove an ingredient, and "
            "explain ingredients like berbere or tsom."
        )