package com.tenza.domain;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

class CoffeeTest {

    private static final BigDecimal CUP = new BigDecimal("3.50");

    @Test
    void pricesByTheCup() {
        assertThat(new Coffee(1, CUP).getPrice()).isEqualByComparingTo("3.50");
        assertThat(new Coffee(3, CUP).getPrice()).isEqualByComparingTo("10.50");
    }

    @Test
    void describesItselfForTheReceipt() {
        assertThat(new Coffee(2, CUP).getDescription())
                .isEqualTo("Ethiopian Coffee\nServed: Jebena pour\nCups: 2\nUnit Price: $3.50\nPrice: $7.00");
    }

    @Test
    void rejectsImpossibleQuantities() {
        assertThatThrownBy(() -> new Coffee(0, CUP)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Coffee(Coffee.MAX_CUPS + 1, CUP)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void coffeeAloneIsAValidOrder() {
        Order order = new Order();
        order.addItem(new Coffee(1, CUP));
        assertDoesNotThrow(order::validateForCheckout);
    }
}
