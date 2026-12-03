"""Pydantic models. PizzaConfig mirrors the Spring Boot PizzaRequest exactly."""
from __future__ import annotations

from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

Size = Literal["PERSONAL", "MEDIUM", "LARGE"]


class ToppingPick(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    extra: bool = False


class PizzaConfig(BaseModel):
    model_config = ConfigDict(extra="ignore")

    signatureType: Optional[Literal["TIBS_SUPREME", "TSOM_GARDEN"]] = None
    size: Size = "MEDIUM"
    crust: str = "REGULAR"
    toppings: list[ToppingPick] = Field(default_factory=list, max_length=30)
    sauces: list[str] = Field(default_factory=list, max_length=6)
    sides: list[str] = Field(default_factory=list, max_length=2)
    stuffedCrust: bool = False


class Nutrients(BaseModel):
    kcal: float = 0
    protein_g: float = 0
    carbs_g: float = 0
    fat_g: float = 0
    saturated_fat_g: float = 0
    fiber_g: float = 0
    sugar_g: float = 0
    sodium_mg: float = 0

    def plus(self, other: "Nutrients", factor: float = 1.0) -> "Nutrients":
        return Nutrients(**{k: getattr(self, k) + getattr(other, k) * factor for k in Nutrients.model_fields})

    def scaled(self, factor: float) -> "Nutrients":
        return Nutrients(**{k: getattr(self, k) * factor for k in Nutrients.model_fields})

    def rounded(self) -> "Nutrients":
        return Nutrients(**{k: round(getattr(self, k), 0 if k in ("kcal", "sodium_mg") else 1) for k in Nutrients.model_fields})


class IngredientLine(BaseModel):
    name: str
    kind: str
    grams: float
    nutrients: Nutrients
    sources: list[dict]
    note: Optional[str] = None


class Dietary(BaseModel):
    vegan: bool
    vegetarian: bool
    contains: list[str]


class NutritionReport(BaseModel):
    pizza: PizzaConfig
    size: Size
    slices: int
    servingDescription: str
    servingGrams: float
    totalGrams: float
    whole: Nutrients
    perServing: Nutrients
    proteinPer100Kcal: float
    ingredients: list[IngredientLine]
    dietary: Dietary
    dataSource: str
    disclaimer: str


class Goal(str, Enum):
    HIGH_PROTEIN = "HIGH_PROTEIN"
    HIGH_FIBER = "HIGH_FIBER"
    LOWER_CALORIE = "LOWER_CALORIE"
    PLANT_BASED = "PLANT_BASED"
    VEGAN = "VEGAN"
    BALANCED = "BALANCED"
    PROTEIN_MODERATE_CALORIE = "PROTEIN_MODERATE_CALORIE"


class RecommendationRequest(BaseModel):
    goals: list[Goal] = Field(min_length=1, max_length=4)
    maxCaloriesPerSlice: Optional[int] = Field(default=None, ge=100, le=1500)
    minProteinPerSlice: Optional[int] = Field(default=None, ge=0, le=80)
    minFiberPerSlice: Optional[int] = Field(default=None, ge=0, le=30)
    avoidIngredients: list[str] = Field(default_factory=list, max_length=10)
    basePizza: Optional[PizzaConfig] = None
    size: Optional[Size] = None


class Changes(BaseModel):
    added: list[str] = Field(default_factory=list)
    removed: list[str] = Field(default_factory=list)
    extra: list[str] = Field(default_factory=list)
    crust: Optional[dict] = None


class Recommendation(BaseModel):
    title: str
    kind: Literal["signature", "variation", "custom"]
    pizza: PizzaConfig
    perServing: Nutrients
    whole: Nutrients
    dietary: Dietary
    changes: Changes
    comparedTo: Optional[str] = None
    deltaPerServing: Optional[Nutrients] = None
    matchedGoals: list[Goal]
    explanation: str


class RecommendationResponse(BaseModel):
    goals: list[Goal]
    recommendations: list[Recommendation]
    source: Literal["llm", "rules"]
    disclaimer: str


class ChatTurn(BaseModel):
    role: str = Field(max_length=10)
    content: str = Field(max_length=2000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=800)
    currentPizza: Optional[PizzaConfig] = None
    history: list[ChatTurn] = Field(default_factory=list, max_length=8)


class ComparisonRow(BaseModel):
    name: str
    pizza: PizzaConfig
    perServing: Nutrients
    dietary: Dietary


class ChatResponse(BaseModel):
    answer: str
    intent: str
    suggestions: list[Recommendation] = Field(default_factory=list)
    comparison: list[ComparisonRow] = Field(default_factory=list)
    source: Literal["llm", "rules"]
    llm: dict
    disclaimer: str
