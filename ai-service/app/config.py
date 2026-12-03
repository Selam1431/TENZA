"""Environment-based configuration for TENZA Intelligence."""

from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:

    # Backend connection
    backend_url: str = os.getenv(
        "BACKEND_URL", "http://localhost:8080"
    )

    menu_cache_seconds: int = int(
        os.getenv("MENU_CACHE_SECONDS", "60")
    )

    # AI provider
    llm_provider: str = os.getenv(
        "AI_LLM_PROVIDER", "ollama"
    ).lower()

    llm_model: str = os.getenv(
        "AI_LLM_MODEL", "gemma3:4b"
    )

    ollama_url: str = os.getenv(
        "OLLAMA_URL", "http://localhost:11434"
    )

    anthropic_api_key: str = os.getenv(
        "ANTHROPIC_API_KEY", ""
    )

    llm_timeout_seconds: float = float(
        os.getenv("AI_LLM_TIMEOUT_SECONDS", "120")
    )

    # Ollama performance settings
    llm_temperature: float = float(
        os.getenv("AI_LLM_TEMPERATURE", "0.2")
    )

    llm_context_size: int = int(
        os.getenv("AI_LLM_CONTEXT_SIZE", "4096")
    )

    llm_intent_max_tokens: int = int(
        os.getenv("AI_LLM_INTENT_MAX_TOKENS", "256")
    )

    llm_answer_max_tokens: int = int(
        os.getenv("AI_LLM_ANSWER_MAX_TOKENS", "128")
    )

    llm_keep_alive: str = os.getenv(
        "AI_LLM_KEEP_ALIVE", "30m"
    )


def get_settings() -> Settings:
    return Settings()