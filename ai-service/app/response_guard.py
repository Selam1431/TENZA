"""Grounded response generation for TENZA Intelligence."""

from __future__ import annotations

from .models import ComparisonRow, Recommendation


class ResponseGuard:

    # Only approved, fact-free introductions are allowed.
    INTRODUCTIONS = {
        "1": "Here is what I recommend for you.",
        "2": "Let's find your perfect pizza.",
        "3": "Here are some delicious options to consider.",
        "4": "Here is what I found for you.",
        "5": "Let's explore your options."
    }

    @staticmethod
    def safe_intro(model_output: str | None) -> str:

        if not model_output:
            return ""

        choice = model_output.strip()

        return ResponseGuard.INTRODUCTIONS.get(
            choice, ""
        )

    @staticmethod
    def dietary_label(dietary) -> str:

        if dietary.vegan:
            return "Vegan"

        if dietary.vegetarian:
            return "Vegetarian, not vegan"

        return "Not vegan or vegetarian"

    @staticmethod
    def recommendation_facts(
            recommendations: list[Recommendation]
    ) -> str:

        sections = []

        for recommendation in recommendations:

            nutrients = recommendation.perServing

            dietary = ResponseGuard.dietary_label(
                recommendation.dietary
            )

            section = (
                f"{recommendation.title}: "
                f"{nutrients.kcal:g} kcal, "
                f"{nutrients.protein_g:g} g protein, "
                f"{nutrients.fiber_g:g} g fiber per slice. "
                f"{dietary}."
            )

            sections.append(section)

        return "\n\n".join(sections)

    @staticmethod
    def comparison_facts(
            comparisons: list[ComparisonRow]
    ) -> str:

        sections = []

        for comparison in comparisons:

            nutrients = comparison.perServing

            dietary = ResponseGuard.dietary_label(
                comparison.dietary
            )

            section = (
                f"{comparison.name}: "
                f"{nutrients.kcal:g} kcal, "
                f"{nutrients.protein_g:g} g protein, "
                f"{nutrients.fiber_g:g} g fiber, "
                f"{nutrients.fat_g:g} g fat, "
                f"{nutrients.sodium_mg:g} mg sodium "
                f"per slice. {dietary}."
            )

            sections.append(section)

        return "\n\n".join(sections)

    @staticmethod
    def build_response(
            draft: str,
            suggestions: list[Recommendation],
            comparisons: list[ComparisonRow],
            introduction: str = ""
    ) -> str:

        sections = []

        if introduction:
            sections.append(introduction)

        if draft:
            sections.append(draft)

        if suggestions:

            sections.append(
                ResponseGuard.recommendation_facts(
                    suggestions
                )
            )

        elif comparisons:

            sections.append(
                ResponseGuard.comparison_facts(
                    comparisons
                )
            )

        return "\n\n".join(sections)