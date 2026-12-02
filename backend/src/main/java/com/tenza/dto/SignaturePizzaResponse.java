package com.tenza.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record SignaturePizzaResponse(
        String type,
        String name,
        String description,
        String size,
        String crust,
        List<String> toppings,
        List<String> sauces,
        BigDecimal price,
        // Price of the default recipe at every size, so clients never compute it
        Map<String, BigDecimal> pricesBySize
) {
    public SignaturePizzaResponse {
        toppings = List.copyOf(toppings);
        sauces = List.copyOf(sauces);
        pricesBySize = Map.copyOf(pricesBySize);
    }
}
