package com.tenza.service;

import com.tenza.domain.*;
import com.tenza.dto.*;
import com.tenza.exception.InvalidOrderException;

import org.springframework.stereotype.Service;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class OrderService {

    private final PizzaService pizzaService;
    private final MenuService menuService;
    private final TaxService taxService;

    public OrderService(
            PizzaService pizzaService,
            MenuService menuService,
            TaxService taxService
    ) {
        this.pizzaService = pizzaService;
        this.menuService = menuService;
        this.taxService = taxService;
    }

    public OrderResponse calculateOrder(OrderRequest request) {

        Order order = new Order();

        request.pizzas().stream()
                .map(this::buildPizza)
                .forEach(order::addItem);

        request.drinks().stream()
                .map(this::buildDrink)
                .forEach(order::addItem);

        request.garlicKnots().stream()
                .map(this::buildGarlicKnots)
                .forEach(order::addItem);

        request.coffees().stream()
                .map(this::buildCoffee)
                .forEach(order::addItem);

        // Validate order
        try {
            order.validateForCheckout();
        } catch (IllegalStateException exception) {
            throw new InvalidOrderException(
                    exception.getMessage()
            );
        }

        // Convert order items into response objects
        List<OrderItemResponse> items = order.getItems()
                .stream()
                .map(item -> new OrderItemResponse(
                        item.getName(),
                        item.getDescription(),
                        item.getPrice()
                ))
                .toList();

        TaxService.TaxBreakdown tax = taxService.calculate(order.getTotalPrice());

        return new OrderResponse(
                items,
                tax.subtotal(),
                tax.taxRate(),
                tax.taxAmount(),
                tax.total()
        );
    }

    /**
     * Validates one pizza against the live menu and returns its authoritative
     * price. Used for AI-suggested pizzas before they reach a customer.
     */
    public PizzaQuoteResponse quotePizza(PizzaRequest request) {
        Pizza pizza = buildPizza(request);
        return new PizzaQuoteResponse(
                pizza.getName(),
                pizza.getDescription(),
                pizza.getPrice()
        );
    }

    private Pizza buildPizza(PizzaRequest request) {
        if (request.size() == null || request.crust() == null
                || request.toppings() == null || request.sauces() == null
                || request.sides() == null) {
            throw new InvalidOrderException(
                    "Pizza size, crust, toppings, sauces and sides are required");
        }

        Pizza pizza;

        if (request.signatureType() != null) {

            pizza = new SignaturePizza(
                    request.signatureType(),
                    request.size(),
                    request.crust()
            );

            pizza.getToppings().forEach(pizza::removeTopping);
            pizza.getSauces().forEach(pizza::removeSauce);
            pizza.getSides().forEach(pizza::removeSide);

        } else {

            pizza = new Pizza(
                    request.size(),
                    request.crust()
            );
        }

        pizza.setStuffedCrust(request.stuffedCrust());

        List<ToppingResponse> catalog =
                pizzaService.getAvailableToppings(request.size());

        Set<String> selectedToppings = new HashSet<>();

        request.toppings().forEach(toppingRequest -> {

            ToppingResponse topping = catalog.stream()
                    .filter(item -> item.name()
                            .equalsIgnoreCase(toppingRequest.name()))
                    .findFirst()
                    .orElseThrow(() -> new InvalidOrderException(
                            "Invalid topping: " + toppingRequest.name()
                    ));

            String toppingKey =
                    topping.name().toUpperCase(Locale.ROOT);

            if (!selectedToppings.add(toppingKey)) {
                throw new InvalidOrderException(
                        "Duplicate topping: " + topping.name()
                );
            }

            pizza.addTopping(new Topping(
                    topping.name(),
                    Topping.Category.valueOf(topping.category()),
                    toppingRequest.extra()
            ));
        });

        request.sauces().stream()
                .distinct()
                .forEach(pizza::addSauce);

        request.sides().stream()
                .distinct()
                .forEach(pizza::addSide);

        return pizza;
    }

    private Drink buildDrink(DrinkRequest request) {

        String flavor = menuService.getDrinkFlavors()
                .stream()
                .filter(option ->
                        option.name().equalsIgnoreCase(request.flavor())
                                || option.displayName()
                                .equalsIgnoreCase(request.flavor())
                )
                .findFirst()
                .map(MenuOptionResponse::displayName)
                .orElseThrow(() -> new InvalidOrderException(
                        "Invalid drink flavor: " + request.flavor()
                ));

        return new Drink(request.size(), flavor);
    }

    private Coffee buildCoffee(CoffeeRequest request) {
        try {
            return menuService.createCoffee(request.cups());
        } catch (IllegalArgumentException exception) {
            throw new InvalidOrderException(exception.getMessage());
        }
    }

    private GarlicKnots buildGarlicKnots(
            GarlicKnotsRequest request
    ) {
        return new GarlicKnots(request.quantity());
    }
}