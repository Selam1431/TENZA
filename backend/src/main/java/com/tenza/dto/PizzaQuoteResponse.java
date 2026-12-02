package com.tenza.dto;

import java.math.BigDecimal;

/** Authoritative price and receipt description for one validated pizza. */
public record PizzaQuoteResponse(
        String name,
        String description,
        BigDecimal price
) {
}
