package com.tenza.dto;

import java.math.BigDecimal;

public record DrinkSizeResponse(
        String name,
        String displayName,
        BigDecimal price
) {
}