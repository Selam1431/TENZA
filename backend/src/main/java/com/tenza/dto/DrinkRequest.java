package com.tenza.dto;

import com.tenza.domain.Drink;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record DrinkRequest(

        @NotNull(message = "Drink size is required")
        Drink.Size size,

        @NotBlank(message = "Drink flavor is required")
        String flavor

) {
}