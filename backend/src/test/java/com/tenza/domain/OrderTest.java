package com.tenza.domain;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class OrderTest {

    @Test
    void shouldCalculateDrinkPrice() {

        Drink drink = new Drink(
                Drink.Size.LARGE,
                "Coke"
        );

        assertEquals(
                new BigDecimal("3.00"),
                drink.getPrice()
        );
    }

    @Test
    void shouldCalculateGarlicKnotsPrice() {

        GarlicKnots garlicKnots = new GarlicKnots(2);

        assertEquals(
                new BigDecimal("3.00"),
                garlicKnots.getPrice()
        );
    }

    @Test
    void shouldCalculateCompleteOrderTotal() {

        Order order = new Order();

        Pizza pizza = new Pizza(
                Pizza.Size.MEDIUM,
                Pizza.Crust.THIN
        );

        pizza.addTopping(new Topping(
                "Pepperoni",
                Topping.Category.MEAT,
                true
        ));

        pizza.addTopping(new Topping(
                "Mozzarella",
                Topping.Category.CHEESE
        ));

        order.addItem(pizza);

        order.addItem(new Drink(
                Drink.Size.LARGE,
                "Coke"
        ));

        order.addItem(new GarlicKnots(2));

        assertEquals(
                new BigDecimal("22.50"),
                order.getTotalPrice()
        );
    }

    @Test
    void shouldRejectEmptyOrder() {

        Order order = new Order();

        assertThrows(
                IllegalStateException.class,
                order::validateForCheckout
        );
    }

    @Test
    void shouldAllowOrderWithOnlyDrink() {

        Order order = new Order();

        order.addItem(new Drink(
                Drink.Size.SMALL,
                "Sprite"
        ));

        assertDoesNotThrow(
                order::validateForCheckout
        );
    }

    @Test
    void shouldRemoveItemFromOrder() {

        Order order = new Order();

        Drink drink = new Drink(
                Drink.Size.MEDIUM,
                "Coke"
        );

        order.addItem(drink);
        order.removeItem(drink);

        assertTrue(order.isEmpty());
    }

    @Test
    void shouldClearOrder() {

        Order order = new Order();

        order.addItem(new GarlicKnots(3));

        order.clear();

        assertTrue(order.isEmpty());
    }

    @Test
    void shouldRejectInvalidGarlicKnotsQuantity() {

        assertThrows(
                IllegalArgumentException.class,
                () -> new GarlicKnots(0)
        );
    }
}