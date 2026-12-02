package com.tenza.service;

import com.tenza.domain.Pizza;
import com.tenza.domain.SignaturePizza;
import com.tenza.domain.Topping;

import com.tenza.dto.PizzaSizeResponse;
import com.tenza.dto.MenuOptionResponse;
import com.tenza.dto.ToppingResponse;
import com.tenza.dto.SignaturePizzaResponse;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;

@Service
public class PizzaService {

    // Available topping catalog
    private static final List<Topping> TOPPING_CATALOG = List.of(

            // Meat toppings
            new Topping("Pepperoni", Topping.Category.MEAT),
            new Topping("Sausage", Topping.Category.MEAT),
            new Topping("Ham", Topping.Category.MEAT),
            new Topping("Bacon", Topping.Category.MEAT),
            new Topping("Chicken", Topping.Category.MEAT),
            new Topping("Meatball", Topping.Category.MEAT),
            new Topping("Seasoned Beef", Topping.Category.MEAT),

            // Cheese toppings
            new Topping("Mozzarella", Topping.Category.CHEESE),
            new Topping("Parmesan", Topping.Category.CHEESE),
            new Topping("Ricotta", Topping.Category.CHEESE),
            new Topping("Goat Cheese", Topping.Category.CHEESE),
            new Topping("Feta", Topping.Category.CHEESE),

            // Regular toppings
            new Topping("Onions", Topping.Category.REGULAR),
            new Topping("Mushrooms", Topping.Category.REGULAR),
            new Topping("Bell Peppers", Topping.Category.REGULAR),
            new Topping("Olives", Topping.Category.REGULAR),
            new Topping("Tomatoes", Topping.Category.REGULAR),
            new Topping("Spinach", Topping.Category.REGULAR),
            new Topping("Basil", Topping.Category.REGULAR),
            new Topping("Pineapple", Topping.Category.REGULAR),
            new Topping("Anchovies", Topping.Category.REGULAR),
            new Topping("Red Onions", Topping.Category.REGULAR),
            new Topping("Rosemary", Topping.Category.REGULAR),
            new Topping("Berbere", Topping.Category.REGULAR),
            new Topping("Cherry Tomatoes", Topping.Category.REGULAR),

            // Plant proteins
            new Topping("Seasoned Tofu", Topping.Category.PLANT_PROTEIN),
            new Topping("Lentils", Topping.Category.PLANT_PROTEIN),
            new Topping("Chickpeas", Topping.Category.PLANT_PROTEIN)
    );

    // Signature pizzas
    public List<SignaturePizzaResponse> getSignaturePizzas() {

        return Arrays.stream(SignaturePizza.Type.values())
                .map(type -> new SignaturePizza(
                        type,
                        Pizza.Size.MEDIUM,
                        Pizza.Crust.REGULAR
                ))
                .map(this::toSignaturePizzaResponse)
                .toList();
    }

    // Convert signature pizza domain object into DTO
    private SignaturePizzaResponse toSignaturePizzaResponse(
            SignaturePizza pizza
    ) {
        List<String> toppings = pizza.getToppings()
                .stream()
                .map(Topping::getName)
                .toList();

        List<String> sauces = pizza.getSauces()
                .stream()
                .map(Pizza.Sauce::getDisplayName)
                .toList();

        Map<String, BigDecimal> pricesBySize = new LinkedHashMap<>();
        for (Pizza.Size size : Pizza.Size.values()) {
            pricesBySize.put(
                    size.name(),
                    new SignaturePizza(pizza.getType(), size, pizza.getCrust()).getPrice()
            );
        }

        return new SignaturePizzaResponse(
                pizza.getType().name(),
                pizza.getName(),
                pizza.getType().getDescription(),
                pizza.getSize().name(),
                pizza.getCrust().name(),
                toppings,
                sauces,
                pizza.getPrice(),
                pricesBySize
        );
    }

    // Pizza sizes
    public List<PizzaSizeResponse> getAvailableSizes() {

        return Arrays.stream(Pizza.Size.values())
                .map(size -> new PizzaSizeResponse(
                        size.name(),
                        formatDisplayName(size.name()),
                        size.getInches(),
                        size.getBasePrice()
                ))
                .toList();
    }

    // Crust options
    public List<MenuOptionResponse> getAvailableCrusts() {

        return Arrays.stream(Pizza.Crust.values())
                .map(crust -> new MenuOptionResponse(
                        crust.name(),
                        crust.getDisplayName()
                ))
                .toList();
    }

    // Sauce options
    public List<MenuOptionResponse> getAvailableSauces() {

        return Arrays.stream(Pizza.Sauce.values())
                .map(sauce -> new MenuOptionResponse(
                        sauce.name(),
                        sauce.getDisplayName()
                ))
                .toList();
    }

    // Side options
    public List<MenuOptionResponse> getAvailableSides() {

        return Arrays.stream(Pizza.Side.values())
                .map(side -> new MenuOptionResponse(
                        side.name(),
                        side.getDisplayName()
                ))
                .toList();
    }

    // Available toppings based on pizza size
    public List<ToppingResponse> getAvailableToppings(
            Pizza.Size size
    ) {

        return TOPPING_CATALOG.stream()
                .map(topping -> {

                    BigDecimal regularPrice =
                            topping.getCategory().getPrice(size);

                    BigDecimal totalExtraPrice =
                            topping.getCategory().getPrice(size, true);

                    BigDecimal extraPrice =
                            totalExtraPrice.subtract(regularPrice);

                    return new ToppingResponse(
                            topping.getName(),
                            topping.getCategory().name(),
                            regularPrice,
                            extraPrice
                    );
                })
                .toList();
    }

    // Format pizza size names
    private String formatDisplayName(String name) {

        return name.substring(0, 1).toUpperCase(Locale.ROOT)
                + name.substring(1).toLowerCase(Locale.ROOT);
    }
}