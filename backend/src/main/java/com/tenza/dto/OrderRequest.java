package com.tenza.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record OrderRequest(
        @NotNull(message = "Pizzas list is required")
        List<@NotNull @Valid PizzaRequest> pizzas,

        @NotNull(message = "Drinks list is required")
        List<@NotNull @Valid DrinkRequest> drinks,

        @NotNull(message = "Garlic knots list is required")
        List<@NotNull @Valid GarlicKnotsRequest> garlicKnots,

        // Optional, so clients written before coffee existed keep working
        List<@NotNull @Valid CoffeeRequest> coffees
) {
    public OrderRequest {
        coffees = coffees == null ? List.of() : coffees;
    }

    public OrderRequest(
            List<PizzaRequest> pizzas,
            List<DrinkRequest> drinks,
            List<GarlicKnotsRequest> garlicKnots
    ) {
        this(pizzas, drinks, garlicKnots, List.of());
    }
}
