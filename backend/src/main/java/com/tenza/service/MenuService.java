package com.tenza.service;

import com.tenza.config.TenzaProperties;
import com.tenza.domain.Coffee;
import com.tenza.domain.Drink;
import com.tenza.domain.Pizza;
import com.tenza.domain.GarlicKnots;

import com.tenza.dto.CoffeeResponse;
import com.tenza.dto.DrinkSizeResponse;
import com.tenza.dto.MenuResponse;
import com.tenza.dto.TaxInfoResponse;
import com.tenza.dto.ToppingResponse;
import com.tenza.dto.GarlicKnotsResponse;
import com.tenza.dto.MenuOptionResponse;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.List;
import java.util.Locale;

@Service
public class MenuService {

    private final PizzaService pizzaService;
    private final TaxService taxService;
    private final BigDecimal coffeePrice;

    public MenuService(
            PizzaService pizzaService,
            TaxService taxService,
            TenzaProperties properties
    ) {
        this.pizzaService = pizzaService;
        this.taxService = taxService;
        this.coffeePrice = properties.coffee().price();
    }


    // Available drink flavors
    private static final List<String> DRINK_FLAVORS = List.of(
            "Coke",
            "Diet Coke",
            "Sprite",
            "Fanta",
            "Lemonade",
            "Water"
    );

    // Available drink sizes and prices
    public List<DrinkSizeResponse> getDrinkSizes() {

        return Arrays.stream(Drink.Size.values())
                .map(size -> new DrinkSizeResponse(
                        size.name(),
                        formatDisplayName(size.name()),
                        size.getPrice()
                ))
                .toList();
    }

    // Available drink flavors
    public List<MenuOptionResponse> getDrinkFlavors() {

        return DRINK_FLAVORS.stream()
                .map(flavor -> new MenuOptionResponse(
                        flavor.toUpperCase(Locale.ROOT)
                                .replace(" ", "_"),
                        flavor
                ))
                .toList();
    }

    // Garlic knots information
    public GarlicKnotsResponse getGarlicKnots() {

        GarlicKnots garlicKnots = new GarlicKnots(1);

        return new GarlicKnotsResponse(
                garlicKnots.getName(),
                garlicKnots.getPrice()
        );
    }

    // Traditional Ethiopian coffee, priced per cup from configuration
    public CoffeeResponse getCoffee() {
        Coffee cup = createCoffee(1);
        return new CoffeeResponse(
                cup.getName(),
                "Traditional Ethiopian coffee, roasted and poured from a clay jebena into small cups.",
                cup.getUnitPrice(),
                Coffee.MAX_CUPS
        );
    }

    public Coffee createCoffee(int cups) {
        return new Coffee(cups, coffeePrice);
    }

    // The complete menu in one response
    public MenuResponse getFullMenu() {
        Map<String, List<ToppingResponse>> toppingsBySize = new LinkedHashMap<>();
        for (Pizza.Size size : Pizza.Size.values()) {
            toppingsBySize.put(size.name(), pizzaService.getAvailableToppings(size));
        }
        return new MenuResponse(
                pizzaService.getAvailableSizes(),
                pizzaService.getAvailableCrusts(),
                pizzaService.getAvailableSauces(),
                pizzaService.getAvailableSides(),
                toppingsBySize,
                pizzaService.getSignaturePizzas(),
                getDrinkSizes(),
                getDrinkFlavors(),
                getGarlicKnots(),
                getCoffee(),
                new TaxInfoResponse(taxService.getRate(), taxService.getJurisdiction())
        );
    }

    // Format enum names for display
    private String formatDisplayName(String name) {

        return name.substring(0, 1).toUpperCase(Locale.ROOT)
                + name.substring(1).toLowerCase(Locale.ROOT);
    }
}