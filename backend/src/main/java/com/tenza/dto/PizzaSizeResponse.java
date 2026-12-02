package com.tenza.dto;

import java.math.BigDecimal;

public record PizzaSizeResponse(
        //name is useful for our backend to identify the selected enum.
        String name,
        // is what customers see on the website
        String displayName,
        int inches,
        BigDecimal basePrice
) {
}