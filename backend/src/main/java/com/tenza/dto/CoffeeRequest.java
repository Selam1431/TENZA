package com.tenza.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record CoffeeRequest(
        @Min(value = 1, message = "Order at least 1 cup of coffee")
        @Max(value = 20, message = "Coffee cannot exceed 20 cups")
        int cups
) {
}
