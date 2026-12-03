package com.tenza;

import java.math.BigDecimal;

/**
 * Represents the base class for all products sold by Tenza.
 * Provides shared functionality while allowing subclasses
 * to define their own pricing and descriptions.
 */
public abstract class  Product implements OrderItem  {
    private String name;


    /**
     * Initializes a product with its name.
     * the protected constructor allows subclasses to initialize
     * the product through constructor chaining.
     * @param name
     */
    protected Product(String name) {
        this.name = name;

    }

    /**
     * rReturns the name of the product.
     *
     * @return the product name
     */
    @Override
    public String getName() {
        return name;
    }

    /**
     * Calculate the price based on the specific product type.
     * Concrete subclasses must provide an implementation.
     * @return the calculated product price.
     */
    @Override
    public abstract BigDecimal getPrice();

    /**
     * Return the detail of the specific product.
     * Concrete subclasses must provide their own description.
     * @return the product description.
     */
    @Override
    public abstract String getDescription();

}
