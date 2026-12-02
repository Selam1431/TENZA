package com.tenza.dto;

import java.math.BigDecimal;

public record CoffeeResponse(
        String name,
        String description,
        BigDecimal unitPrice,
        int maxCups
) {
}
