package com.tenza.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Goals a customer picks in TENZA Intelligence. Custom limits are optional.
 */
public record AiRecommendationRequest(
        @NotEmpty(message = "Choose at least one goal")
        @Size(max = 4, message = "Choose up to 4 goals")
        List<@Pattern(regexp = "HIGH_PROTEIN|HIGH_FIBER|LOWER_CALORIE|PLANT_BASED|VEGAN|BALANCED|PROTEIN_MODERATE_CALORIE",
                message = "Unknown goal") String> goals,

        // Optional custom per-slice limits
        @Min(100) @Max(1500) Integer maxCaloriesPerSlice,
        @Min(0) @Max(80) Integer minProteinPerSlice,
        @Min(0) @Max(30) Integer minFiberPerSlice,

        @Size(max = 10) List<@Size(max = 40) String> avoidIngredients,

        // A pizza to improve instead of starting from scratch
        @Valid PizzaRequest basePizza,

        @Pattern(regexp = "PERSONAL|MEDIUM|LARGE", message = "Unknown size") String size
) {
    public AiRecommendationRequest {
        avoidIngredients = avoidIngredients == null ? List.of() : avoidIngredients;
    }
}
