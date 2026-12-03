"""Safe conversational introductions for TENZA Intelligence."""

from __future__ import annotations

import logging
import time

import httpx

from .config import Settings
from .response_guard import ResponseGuard


log = logging.getLogger("tenza.response_provider")


SYSTEM_PROMPT = """Choose a friendly introduction for a pizza assistant.

1: Recommendation
2: Personalized pizza building
3: Exploring options
4: Nutrition information
5: General questions

Return only one digit from 1 to 5.
Do not include explanations or other text.
"""


class ResponseProvider:

    def __init__(self, settings: Settings):

        self.settings = settings
        self.url = settings.ollama_url.rstrip("/")
        self.model = settings.llm_model

    def generate_intro(self, question: str) -> str:

        fallback = "Here is what I found for you."

        if self.settings.llm_provider != "ollama":
            return fallback

        body = {
            "model": self.model,
            "stream": False,
            "keep_alive": self.settings.llm_keep_alive,

            "options": {
                "temperature": 0,
                "num_ctx": self.settings.llm_context_size,
                "num_predict": 8
            },

            "messages": [
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT
                },
                {
                    "role": "user",
                    "content": question
                }
            ]
        }

        start = time.perf_counter()

        try:

            with httpx.Client(
                    timeout=self.settings.llm_timeout_seconds
            ) as client:

                response = client.post(
                    f"{self.url}/api/chat",
                    json=body
                )

                response.raise_for_status()

                result = response.json()

            output = result["message"]["content"]

            introduction = ResponseGuard.safe_intro(output)

            elapsed = time.perf_counter() - start

            log.info(
                "Safe introduction model=%s elapsed=%.2fs",
                self.model,
                elapsed
            )

            return introduction or fallback

        except (
                httpx.HTTPError,
                ValueError,
                KeyError,
                TypeError
        ) as exc:

            log.warning(
                "Introduction generation failed: %s",
                exc
            )

            return fallback