package com.tenza.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

public record GarlicKnotsRequest(

        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 99, message = "Quantity cannot exceed 99")
        int quantity

) {
}