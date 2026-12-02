package com.tenza.domain;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class PizzaTest {

    @Test
    void shouldCalculatePersonalPizzaPrice() {

        Pizza pizza = new Pizza(
                Pizza.Size.PERSONAL,
                Pizza.Crust.THIN
        );

        assertEquals(
                new BigDecimal("8.50"),
                pizza.getPrice()
        );
    }

    @Test
    void shouldCalculateMediumPizzaPrice() {

        Pizza pizza = new Pizza(
                Pizza.Size.MEDIUM,
                Pizza.Crust.REGULAR
        );

        assertEquals(
                new BigDecimal("12.00"),
                pizza.getPrice()
        );
    }

    @Test
    void shouldCalculateLargePizzaPrice() {

        Pizza pizza = new Pizza(
                Pizza.Size.LARGE,
                Pizza.Crust.THICK
        );

        assertEquals(
                new BigDecimal("16.50"),
                pizza.getPrice()
        );
    }

    @Test
    void shouldCalculatePizzaWithMeatAndCheese() {

        Pizza pizza = new Pizza(
                Pizza.Size.MEDIUM,
                Pizza.Crust.THIN
        );

        pizza.addTopping(new Topping(
                "Pepperoni",
                Topping.Category.MEAT
        ));

        pizza.addTopping(new Topping(
                "Mozzarella",
                Topping.Category.CHEESE
        ));

        assertEquals(
                new BigDecimal("15.50"),
                pizza.getPrice()
        );
    }

    @Test
    void shouldCalculateExtraToppingPrice() {

        Pizza pizza = new Pizza(
                Pizza.Size.MEDIUM,
                Pizza.Crust.THIN
        );

        pizza.addTopping(new Topping(
                "Pepperoni",
                Topping.Category.MEAT,
                true
        ));

        assertEquals(
                new BigDecimal("15.00"),
                pizza.getPrice()
        );
    }

    @Test
    void shouldNotChargeForRegularToppings() {

        Pizza pizza = new Pizza(
                Pizza.Size.LARGE,
                Pizza.Crust.THIN
        );

        pizza.addTopping(new Topping(
                "Mushrooms",
                Topping.Category.REGULAR
        ));

        assertEquals(
                new BigDecimal("16.50"),
                pizza.getPrice()
        );
    }

    @Test
    void shouldUpdatePriceWhenToppingIsRemoved() {

        Pizza pizza = new Pizza(
                Pizza.Size.MEDIUM,
                Pizza.Crust.REGULAR
        );

        Topping topping = new Topping(
                "Pepperoni",
                Topping.Category.MEAT
        );

        pizza.addTopping(topping);
        pizza.removeTopping(topping);

        assertEquals(
                new BigDecimal("12.00"),
                pizza.getPrice()
        );
    }
}