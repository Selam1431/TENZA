"""TENZA Intelligence: FastAPI nutrition and recommendation service.

Spring Boot owns the menu, prices and orders. This service calculates nutrition from USDA data,
searches real menu combinations for a customer's goals, and uses an LLM (when available) only to
understand questions and phrase answers.
"""
from __future__ import annotations

import logging
from functools import lru_cache

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel

from .assistant import Assistant
from .catalog import Catalog, get_catalog
from .config import get_settings
from .llm import LLMProvider, make_provider
from .menu import MenuClient, MenuUnavailable
from .models import ChatRequest, ChatResponse, NutritionReport, PizzaConfig, RecommendationRequest, RecommendationResponse
from .nutrition import DISCLAIMER, UnknownIngredient, analyze
from .recommender import Recommender

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
app = FastAPI(title="TENZA Intelligence", version="1.0.0",
              description="Nutrition analysis and personalized pizza recommendations for TENZA.")


@lru_cache
def get_menu_client() -> MenuClient:
    s = get_settings()
    return MenuClient(s.backend_url, get_catalog(), s.menu_cache_seconds)


@lru_cache
def get_llm() -> LLMProvider:
    return make_provider(get_settings())


def menu_or_503(client: MenuClient = Depends(get_menu_client)):
    try:
        return client.get()
    except MenuUnavailable as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


class AnalyzeRequest(BaseModel):
    pizza: PizzaConfig


@app.get("/health")
def health(llm: LLMProvider = Depends(get_llm)):
    return {"status": "UP", "llm": llm.describe(),
            "fallback": "Rule-based answers are used whenever the LLM is unavailable."}


@app.get("/v1/catalog")
def catalog_info(catalog: Catalog = Depends(get_catalog)):
    """Where every number comes from: USDA FDC IDs and TENZA portion assumptions."""
    return {"about": catalog.about,
            "items": {k: {**v, "components": [{**c, "description": catalog.foods[str(c["fdcId"])]["description"]}
                                              for c in v["components"]]} for k, v in catalog.items.items()}}


@app.post("/v1/nutrition/analyze", response_model=NutritionReport)
def analyze_pizza(body: AnalyzeRequest, menu=Depends(menu_or_503), catalog: Catalog = Depends(get_catalog)):
    if not menu.is_valid(body.pizza):
        raise HTTPException(status_code=422, detail="Pizza contains options that are not on the current menu")
    try:
        return analyze(body.pizza, catalog)
    except UnknownIngredient as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/v1/recommendations", response_model=RecommendationResponse)
def recommendations(body: RecommendationRequest, menu=Depends(menu_or_503), catalog: Catalog = Depends(get_catalog)):
    if body.basePizza and not menu.is_valid(body.basePizza):
        body = body.model_copy(update={"basePizza": None})
    recs = Recommender(menu, catalog).recommend(body)
    return RecommendationResponse(goals=body.goals, recommendations=recs, source="rules", disclaimer=DISCLAIMER)


@app.post("/v1/assistant/chat", response_model=ChatResponse)
def chat(body: ChatRequest, menu=Depends(menu_or_503), catalog: Catalog = Depends(get_catalog),
         llm: LLMProvider = Depends(get_llm)):
    return Assistant(menu, catalog, llm).handle(body)
