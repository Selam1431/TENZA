"""Regression tests for grounded TENZA responses."""

import pytest

from app.assistant import Assistant
from app.llm import LLMProvider, ParsedIntent
from app.models import ChatRequest, Dietary
from app.response_guard import ResponseGuard


@pytest.mark.parametrize(
    "vegan, vegetarian, expected",
    [
        (True, True, "Vegan"),
        (False, True, "Vegetarian, not vegan"),
        (False, False, "Not vegan or vegetarian"),
    ]
)
def test_dietary_labels(vegan, vegetarian, expected):

    dietary = Dietary(
        vegan=vegan,
        vegetarian=vegetarian,
        contains=[]
    )

    assert ResponseGuard.dietary_label(dietary) == expected


def test_approved_introduction():

    assert ResponseGuard.safe_intro("1") == (
        "Here is what I recommend for you."
    )


@pytest.mark.parametrize(
    "output",
    [
        "Both pizzas are vegan.",
        "This pizza contains 100 g protein.",
        "Safe for all allergies.",
        "99",
        "",
        None,
    ]
)
def test_unapproved_introductions_are_rejected(output):

    assert ResponseGuard.safe_intro(output) == ""


class HallucinatingLLM(LLMProvider):

    def available(self):
        return True

    def parse_intent(self, *args, **kwargs):

        return ParsedIntent(
            intent="compare",
            pizzas=["TIBS_SUPREME", "TSOM_GARDEN"]
        )

    def write_answer(self, *args, **kwargs):

        raise AssertionError(
            "Unrestricted LLM rewriting must not be called."
        )


def test_llm_cannot_override_dietary_facts(menu, catalog):

    assistant = Assistant(
        menu,
        catalog,
        HallucinatingLLM()
    )

    result = assistant.handle(
        ChatRequest(
            message="tibs or tsom, protein wise?"
        )
    )

    assert result.intent == "compare"
    assert result.source == "rules"
    assert result.llm["usedForUnderstanding"] is True

    rows = {
        row.name: row
        for row in result.comparison
    }

    assert rows["Tibs Supreme"].dietary.vegan is False
    assert rows["Tsom Garden"].dietary.vegan is True

    assert "Not vegan or vegetarian" in result.answer
    assert "Both pizzas are vegan" not in result.answer


def test_vegan_recommendations_remain_vegan(menu, catalog):

    assistant = Assistant(
        menu,
        catalog,
        LLMProvider()
    )

    result = assistant.handle(
        ChatRequest(
            message="Recommend a vegan high protein pizza"
        )
    )

    assert result.suggestions

    assert all(
        pizza.dietary.vegan
        for pizza in result.suggestions
    )