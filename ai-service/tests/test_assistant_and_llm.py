import json

import httpx
import pytest

from app.assistant import Assistant
from app.config import Settings
from app.llm import LLMProvider, OllamaProvider, ParsedIntent, numbers_are_grounded
from app.models import ChatRequest, PizzaConfig, ToppingPick

QUESTIONS = {
    "Which pizza has the most protein?": "most_protein",
    "Can you build me a high-fiber vegan pizza?": "build",
    "How can I increase protein without adding too many calories?": "build",
    "Compare Tibs Supreme and Tsom Garden.": "compare",
    "What happens to my nutrition if I add extra tofu?": "modify",
    "Build me a balanced pizza based on my preferences.": "build",
    "Is this safe for my peanut allergy?": "safety",
    "What is berbere?": "ingredient_info",
}


@pytest.mark.parametrize("question,intent", QUESTIONS.items())
def test_rule_based_understanding(menu, catalog, question, intent):
    out = Assistant(menu, catalog, LLMProvider()).handle(ChatRequest(message=question))
    assert out.intent == intent
    assert out.source == "rules"
    assert out.answer


def test_moderate_calorie_protein_question_uses_the_right_goal(menu, catalog):
    a = Assistant(menu, catalog, LLMProvider())
    parsed, _ = a.understand(ChatRequest(message="How can I increase protein without adding too many calories?"))
    assert [g.value for g in parsed.goals] == ["PROTEIN_MODERATE_CALORIE"]


def test_extra_tofu_raises_protein_and_quotes_both_values(menu, catalog):
    out = Assistant(menu, catalog, LLMProvider()).handle(ChatRequest(message="What happens if I add extra tofu?"))
    s = out.suggestions[0]
    assert any(t.name == "Seasoned Tofu" and t.extra for t in s.pizza.toppings)
    assert s.deltaPerServing.protein_g > 0
    assert f"{s.deltaPerServing.protein_g:+g}" in out.answer


def test_modifying_the_customers_current_pizza(menu, catalog):
    current = PizzaConfig(size="LARGE", crust="THIN", sauces=["MARINARA"], toppings=[ToppingPick(name="Mushrooms")])
    out = Assistant(menu, catalog, LLMProvider()).handle(ChatRequest(message="add chickpeas to my pizza", currentPizza=current))
    assert out.suggestions[0].pizza.size == "LARGE"
    assert {"Mushrooms", "Chickpeas"} == {t.name for t in out.suggestions[0].pizza.toppings}


def test_safety_answers_never_promise_safety(menu, catalog):
    out = Assistant(menu, catalog, LLMProvider()).handle(ChatRequest(message="Is Tsom Garden safe for celiac disease?"))
    assert "can't promise" in out.answer
    assert out.suggestions == []


class FakeLLM(LLMProvider):
    name, model = "fake", "fake-1"

    def __init__(self, intent=None, answer=None, fail=False):
        self.intent, self.answer, self.fail = intent, answer, fail

    def available(self):
        return True

    def parse_intent(self, message, ingredients, crusts):
        if self.fail:
            return None
        return self.intent

    def write_answer(self, question, facts, draft):
        if self.fail or self.answer is None:
            return None
        return self.answer if numbers_are_grounded(self.answer, facts, draft) else None


def test_llm_understanding_is_used_but_numbers_come_from_code(menu, catalog):
    llm = FakeLLM(intent=ParsedIntent(intent="compare", pizzas=["TIBS_SUPREME", "TSOM_GARDEN"]),
                  answer="Tibs Supreme gives 11 g of protein a slice; Tsom Garden gives 8.1 g and is vegan.")
    out = Assistant(menu, catalog, llm).handle(ChatRequest(message="tibs or tsom, protein wise?"))
    assert out.intent == "compare"
    assert out.source == "rules"
    assert out.llm["usedForUnderstanding"] is True
    assert out.llm["usedForUnderstanding"] is True


def test_invented_numbers_from_the_llm_are_discarded(menu, catalog):
    llm = FakeLLM(intent=ParsedIntent(intent="compare", pizzas=["TIBS_SUPREME", "TSOM_GARDEN"]),
                  answer="Tibs Supreme has a whopping 47 g of protein per slice!")
    out = Assistant(menu, catalog, llm).handle(ChatRequest(message="compare them"))
    assert out.source == "rules"
    assert "47" not in out.answer


def test_llm_ingredient_names_are_checked_against_the_menu(menu, catalog):
    llm = FakeLLM(intent=ParsedIntent(intent="modify", pizzas=["TSOM_GARDEN"], add=["unicorn steak", "chickpea"]))
    out = Assistant(menu, catalog, llm).handle(ChatRequest(message="add unicorn steak and chickpeas"))
    names = {t.name for t in out.suggestions[0].pizza.toppings}
    assert "Chickpeas" in names and not any("Unicorn" in n for n in names)


def test_llm_failure_falls_back_to_rules(menu, catalog):
    out = Assistant(menu, catalog, FakeLLM(fail=True)).handle(ChatRequest(message="Which pizza has the most protein?"))
    assert out.intent == "most_protein" and out.source == "rules"


def test_number_guard():
    facts = {"Tibs Supreme": {"protein_g": 11.0, "kcal": 192.0}}
    assert numbers_are_grounded("Tibs has 11 g protein and 192 kcal per slice of a 12-inch pizza.", facts, "")
    assert numbers_are_grounded("About 2 slices.", facts, "")
    assert not numbers_are_grounded("Tibs has 30 g protein.", facts, "")
    assert not numbers_are_grounded("Tibs has 11.7 g protein.", facts, "")


def _ollama(handler):
    return OllamaProvider(Settings(llm_model="llama3.2:3b", ollama_url="http://ollama"), transport=httpx.MockTransport(handler))


def test_ollama_parses_structured_intent():
    def handler(request: httpx.Request):
        if request.url.path == "/api/tags":
            return httpx.Response(200, json={"models": [{"name": "llama3.2:3b"}]})
        body = json.loads(request.content)
        assert body["format"]["properties"]["intent"]  # JSON schema sent for structured output
        return httpx.Response(200, json={"message": {"content": json.dumps({"intent": "build", "goals": ["VEGAN"]})}})
    p = _ollama(handler)
    assert p.available()
    parsed = p.parse_intent("vegan please", ["Spinach"], ["THIN"])
    assert parsed.intent == "build" and [g.value for g in parsed.goals] == ["VEGAN"]


def test_ollama_without_the_model_counts_as_unavailable():
    p = _ollama(lambda r: httpx.Response(200, json={"models": [{"name": "mistral:7b"}]}))
    assert not p.available()
    assert p.parse_intent("hi", [], []) is None


def test_ollama_down_or_malformed_output_returns_none():
    def handler(request):
        if request.url.path == "/api/tags":
            return httpx.Response(200, json={"models": [{"name": "llama3.2:3b"}]})
        return httpx.Response(200, json={"message": {"content": "sure! here you go: not json"}})
    assert _ollama(handler).parse_intent("hi", [], []) is None

    def down(request):
        raise httpx.ConnectError("refused")
    assert not _ollama(down).available()


def test_anthropic_provider_does_not_send_an_ollama_model_name():
    from app.llm import AnthropicProvider
    assert AnthropicProvider(Settings(llm_provider="anthropic", llm_model="llama3.2:3b", anthropic_api_key="x")).model == "claude-haiku-5-5"
    assert AnthropicProvider(Settings(llm_provider="anthropic", llm_model="claude-sonnet-5-5", anthropic_api_key="x")).model == "claude-sonnet-5-5"
