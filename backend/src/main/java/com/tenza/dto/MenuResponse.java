package com.tenza.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** The whole menu in one response, for the web app and the AI service. */
public record MenuResponse(
        List<PizzaSizeResponse> sizes,
        List<MenuOptionResponse> crusts,
        List<MenuOptionResponse> sauces,
        List<MenuOptionResponse> sides,
        Map<String, List<ToppingResponse>> toppingsBySize,
        List<SignaturePizzaResponse> signatures,
        List<DrinkSizeResponse> drinkSizes,
        List<MenuOptionResponse> drinkFlavors,
        GarlicKnotsResponse garlicKnots,
        CoffeeResponse coffee,
        TaxInfoResponse tax
) {
}
