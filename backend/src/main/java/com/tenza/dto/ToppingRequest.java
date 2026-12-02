package com.tenza.dto;

import jakarta.validation.constraints.NotBlank;

public record ToppingRequest(

        @NotBlank(message = "Topping name is required")
        String name,

        boolean extra

) {
}