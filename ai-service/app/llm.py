"""LLM providers for TENZA Intelligence."""

from __future__ import annotations

import json
import logging
import re
import time
from typing import Literal, Optional

import httpx
from pydantic import BaseModel, Field, ValidationError

from .config import Settings
from .models import Goal


log = logging.getLogger("tenza.llm")


Intent = Literal[
    "most_protein",
    "compare",
    "build",
    "modify",
    "ingredient_info",
    "nutrition",
    "safety",
    "help"
]


class ParsedIntent(BaseModel):
    intent: Intent
    goals: list[Goal] = Field(default_factory=list)
    add: list[str] = Field(default_factory=list)
    remove: list[str] = Field(default_factory=list)
    extra: list[str] = Field(default_factory=list)

    pizzas: list[
        Literal["TIBS_SUPREME", "TSOM_GARDEN", "CURRENT"]
    ] = Field(default_factory=list)

    crust: Optional[str] = None
    ingredient: Optional[str] = None


INTENT_SCHEMA = ParsedIntent.model_json_schema()


SYSTEM_PARSE = """Classify the customer's TENZA pizza question as JSON.

Intents:
most_protein: highest protein pizza
compare: compare pizzas
build: recommend or create pizza
modify: change ingredients or crust
ingredient_info: explain ingredients
nutrition: nutritional information
safety: allergies or medical concerns
help: other questions

Goals:
HIGH_PROTEIN, HIGH_FIBER, LOWER_CALORIE,
PLANT_BASED, VEGAN, BALANCED, PROTEIN_MODERATE_CALORIE.

Pizzas: TIBS_SUPREME, TSOM_GARDEN, CURRENT.
Ingredients: {ingredients}.
Crusts: {crusts}.

Use only listed ingredients.
Put doubled ingredients in extra.
Return JSON only.
"""


SYSTEM_ANSWER = """You are TENZA Intelligence.

Rewrite the draft warmly in at most 60 words.
Preserve the original meaning and dietary restrictions.
Use only facts and numbers provided.
Never invent prices, ingredients or nutrition values.
Never guarantee allergy or medical safety.
Return only the answer.
"""


class LLMProvider:

    name = "none"
    model = ""

    def available(self) -> bool:
        return False

    def parse_intent(
            self,
            message: str,
            ingredients: list[str],
            crusts: list[str]
    ) -> ParsedIntent | None:
        return None

    def write_answer(
            self,
            question: str,
            facts: dict,
            draft: str
    ) -> str | None:
        return None

    def describe(self) -> dict:
        return {
            "provider": self.name,
            "model": self.model,
            "available": self.available()
        }


class _JsonLLM(LLMProvider):

    def _complete(
            self,
            system: str,
            user: str,
            schema: dict | None
    ) -> str:
        raise NotImplementedError

    def parse_intent(self, message, ingredients, crusts):

        if not self.available():
            return None

        try:
            system = SYSTEM_PARSE.format(
                ingredients=", ".join(ingredients),
                crusts=", ".join(crusts)
            )

            raw = self._complete(
                system,
                message,
                INTENT_SCHEMA
            )

            return ParsedIntent.model_validate(
                json.loads(_first_json(raw))
            )

        except (
                httpx.HTTPError,
                ValueError,
                ValidationError,
                KeyError
        ) as exc:

            log.warning(
                "LLM intent parsing failed, using rules: %s",
                exc
            )

            return None

    def write_answer(self, question, facts, draft):

        if not self.available():
            return None

        try:
            compact_facts = json.dumps(
                facts,
                separators=(",", ":"),
                ensure_ascii=False
            )

            prompt = (
                f"QUESTION: {question}\n"
                f"FACTS: {compact_facts}\n"
                f"DRAFT: {draft}"
            )

            text = self._complete(
                SYSTEM_ANSWER,
                prompt,
                None
            ).strip()

        except (
                httpx.HTTPError,
                ValueError,
                KeyError
        ) as exc:

            log.warning(
                "LLM answer failed, using draft: %s",
                exc
            )

            return None

        if not text or not numbers_are_grounded(
                text, facts, draft
        ):
            log.warning(
                "LLM answer contained ungrounded numbers; "
                "using deterministic draft"
            )

            return None

        return text


class OllamaProvider(_JsonLLM):

    name = "ollama"

    def __init__(
            self,
            settings: Settings,
            transport: httpx.BaseTransport | None = None
    ):

        self.url = settings.ollama_url.rstrip("/")
        self.model = settings.llm_model
        self.timeout = settings.llm_timeout_seconds
        self.transport = transport

        # Performance configuration
        self.temperature = settings.llm_temperature
        self.context_size = settings.llm_context_size
        self.intent_max_tokens = settings.llm_intent_max_tokens
        self.answer_max_tokens = settings.llm_answer_max_tokens
        self.keep_alive = settings.llm_keep_alive

        # Cache provider health
        self._checked = 0.0
        self._ok = False

    def available(self) -> bool:

        if time.monotonic() - self._checked < 30:
            return self._ok

        self._checked = time.monotonic()

        try:
            with httpx.Client(
                    timeout=2.0,
                    transport=self.transport
            ) as client:

                response = client.get(
                    f"{self.url}/api/tags"
                )

                response.raise_for_status()
                tags = response.json()

            names = {
                model.get("name", "")
                for model in tags.get("models", [])
            }

            self._ok = (
                    self.model in names
                    or f"{self.model}:latest" in names
            )

            if not self._ok:
                log.warning(
                    "Ollama is running but model %s is not pulled",
                    self.model
                )

        except (httpx.HTTPError, ValueError):
            self._ok = False

        return self._ok

    def _complete(self, system, user, schema):

        # Use different output limits for different tasks
        max_tokens = (
            self.intent_max_tokens
            if schema is not None
            else self.answer_max_tokens
        )

        task = (
            "intent"
            if schema is not None
            else "answer"
        )

        body = {
            "model": self.model,
            "stream": False,
            "keep_alive": self.keep_alive,

            "options": {
                "temperature": self.temperature,
                "num_ctx": self.context_size,
                "num_predict": max_tokens
            },

            "messages": [
                {
                    "role": "system",
                    "content": system
                },
                {
                    "role": "user",
                    "content": user
                }
            ]
        }

        if schema is not None:
            body["format"] = schema

        start = time.perf_counter()

        with httpx.Client(
                timeout=self.timeout,
                transport=self.transport
        ) as client:

            response = client.post(
                f"{self.url}/api/chat",
                json=body
            )

            response.raise_for_status()
            result = response.json()

        elapsed = time.perf_counter() - start

        # Ollama returns durations in nanoseconds
        load_seconds = (
                result.get("load_duration", 0) / 1_000_000_000
        )

        prompt_seconds = (
                result.get("prompt_eval_duration", 0)
                / 1_000_000_000
        )

        generation_seconds = (
                result.get("eval_duration", 0)
                / 1_000_000_000
        )

        generated_tokens = result.get("eval_count", 0)

        tokens_per_second = (
            generated_tokens / generation_seconds
            if generation_seconds > 0
            else 0
        )

        log.info(
            "Ollama task=%s model=%s elapsed=%.2fs "
            "load=%.2fs prompt=%.2fs generation=%.2fs "
            "tokens=%s tokens_per_second=%.2f",
            task,
            self.model,
            elapsed,
            load_seconds,
            prompt_seconds,
            generation_seconds,
            generated_tokens,
            tokens_per_second
        )

        # Do not return incomplete answers
        if result.get("done_reason") == "length":
            raise ValueError(
                f"Ollama {task} reached its output token limit"
            )

        return result["message"]["content"]


class AnthropicProvider(_JsonLLM):

    name = "anthropic"

    def __init__(
            self,
            settings: Settings,
            transport: httpx.BaseTransport | None = None
    ):

        self.key = settings.anthropic_api_key

        self.model = (
            settings.llm_model
            if settings.llm_model.startswith("claude")
            else "claude-haiku-5-5"
        )

        self.timeout = settings.llm_timeout_seconds
        self.transport = transport

    def available(self) -> bool:
        return bool(self.key)

    def _complete(self, system, user, schema):

        if schema:
            system += "\nJSON schema: " + json.dumps(schema)

        with httpx.Client(
                timeout=self.timeout,
                transport=self.transport
        ) as client:

            response = client.post(
                "https://api.anthropic.com/v1/messages",

                headers={
                    "x-api-key": self.key,
                    "anthropic-version": "2023-06-01"
                },

                json={
                    "model": self.model,
                    "max_tokens": 400,
                    "system": system,
                    "messages": [
                        {
                            "role": "user",
                            "content": user
                        }
                    ]
                }
            )

            response.raise_for_status()

            return "".join(
                block.get("text", "")
                for block in response.json()["content"]
            )


def make_provider(settings: Settings) -> LLMProvider:

    if settings.llm_provider == "ollama":
        return OllamaProvider(settings)

    if settings.llm_provider == "anthropic":
        return AnthropicProvider(settings)

    return LLMProvider()


def _first_json(text: str) -> str:

    start = text.find("{")
    end = text.rfind("}")

    if start < 0 or end < start:
        raise ValueError("No JSON object in model output")

    return text[start:end + 1]


_NUM = re.compile(r"(?<![\w.])[-+]?\d+(?:\.\d+)?")


def _collect_numbers(obj, out: set[float]) -> None:

    if isinstance(obj, bool):
        return

    if isinstance(obj, (int, float)):
        out.add(round(float(obj), 1))
        out.add(round(abs(float(obj)), 1))

    elif isinstance(obj, str):

        for match in _NUM.findall(obj):
            out.add(round(abs(float(match)), 1))

    elif isinstance(obj, dict):

        for value in obj.values():
            _collect_numbers(value, out)

    elif isinstance(obj, (list, tuple)):

        for value in obj:
            _collect_numbers(value, out)


def numbers_are_grounded(
        text: str,
        facts: dict,
        draft: str
) -> bool:

    allowed: set[float] = {8.0, 12.0, 16.0}

    _collect_numbers(facts, allowed)
    _collect_numbers(draft, allowed)

    rounded = {
        round(number)
        for number in allowed
    }

    for match in _NUM.findall(text):

        value = round(abs(float(match)), 1)

        if value in allowed:
            continue

        if float(value).is_integer() and (
                int(value) in rounded or value <= 3
        ):
            continue

        return False

    return True