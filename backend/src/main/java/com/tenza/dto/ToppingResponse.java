package com.tenza.dto;

import java.math.BigDecimal;

public record ToppingResponse(
        String name,
        String category,
        BigDecimal regularPrice,
        BigDecimal extraPrice
) {
}