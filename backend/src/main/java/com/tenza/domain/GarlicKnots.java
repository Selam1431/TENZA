package com.tenza.domain;

import java.math.BigDecimal;

public class GarlicKnots extends Product {

    private int quantity;

    private static final BigDecimal UNIT_PRICE =
            new BigDecimal("1.50");

    public GarlicKnots(int quantity) {
        super("Garlic Knots");
        setQuantity(quantity);
    }


    public int getQuantity() {
        return quantity;
    }


    public void setQuantity(int quantity) {
        if (quantity <= 0) {
            throw new IllegalArgumentException(
                    "Quantity must be greater than zero.");
        }

        this.quantity = quantity;
    }

    @Override
    public BigDecimal getPrice() {
        return UNIT_PRICE.multiply(
                BigDecimal.valueOf(quantity));
    }

    @Override
    public String getDescription() {
        return getName() + "\n"
                + "Quantity: " + quantity + "\n"
                + "Unit Price: $" + UNIT_PRICE + "\n"
                + "Price: $" + getPrice();
    }
}