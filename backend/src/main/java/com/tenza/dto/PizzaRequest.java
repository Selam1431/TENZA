package com.tenza.dto;

import com.tenza.domain.Pizza;
import com.tenza.domain.SignaturePizza;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PizzaRequest(

        // Null means a custom pizza
        SignaturePizza.Type signatureType,

        @NotNull(message = "Pizza size is required")
        Pizza.Size size,

        @NotNull(message = "Crust type is required")
        Pizza.Crust crust,

        @NotNull(message = "Toppings list is required")
        @Size(max = 30, message = "A pizza can have at most 30 toppings")
        List<@NotNull @Valid ToppingRequest> toppings,

        @NotNull(message = "Sauces list is required")
        List<Pizza.@NotNull Sauce> sauces,

        @NotNull(message = "Sides list is required")
        List<Pizza.@NotNull Side> sides,

        boolean stuffedCrust

) {
}