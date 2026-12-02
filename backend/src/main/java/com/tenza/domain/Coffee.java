package com.tenza.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Traditional Ethiopian coffee (buna), poured from a jebena and sold by the cup.
 * The cup price is configurable, so it is supplied by the menu service rather than hard-coded.
 */
public class Coffee extends Product {

    public static final int MAX_CUPS = 20;

    private final int cups;
    private final BigDecimal unitPrice;

    public Coffee(int cups, BigDecimal unitPrice) {
        super("Ethiopian Coffee");
        if (cups <= 0 || cups > MAX_CUPS) {
            throw new IllegalArgumentException(
                    "Cups must be between 1 and " + MAX_CUPS + ".");
        }
        if (unitPrice == null || unitPrice.signum() < 0) {
            throw new IllegalArgumentException("Coffee price must be zero or more.");
        }
        this.cups = cups;
        this.unitPrice = unitPrice.setScale(2, RoundingMode.HALF_UP);
    }

    public int getCups() {
        return cups;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    @Override
    public BigDecimal getPrice() {
        return unitPrice.multiply(BigDecimal.valueOf(cups));
    }

    @Override
    public String getDescription() {
        return getName() + "\n"
                + "Served: Jebena pour\n"
                + "Cups: " + cups + "\n"
                + "Unit Price: $" + unitPrice + "\n"
                + "Price: $" + getPrice();
    }
}
