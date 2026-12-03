package com.tenza;

import java.math.BigDecimal;

/**
 * Represents a pizza topping with a name, category,
 * and an optional extra portion.
 * Calculates the topping price based on the pizza size
 * and the pricing rules defined by its category.
 */
public class Topping {

    private String name;
    private Category category;
    private boolean extra;

    /**
     * Creates a topping with a regular portion by default.
     *
     * @param name the name of the topping
     * @param category the pricing category of the topping
     */
    public Topping(String name, Category category) {
        this(name, category, false);
    }

    /**
     * Creates a topping with the specified portion option.
     *
     * @param name the name of the topping
     * @param category the pricing category of the topping
     * @param extra whether an extra portion is selected
     */
    public Topping(String name, Category category, boolean extra) {
        this.name = name;
        this.extra = extra;
        this.category = category;
    }

    /**
     * Returns the name of the topping.
     *
     * @return the topping name
     */
    public String getName() {
        return name;
    }

    /**
     * Returns the pricing category of the topping.
     *
     * @return the topping category
     */
    public Category getCategory() {
        return category;
    }

    /**
     * Checks whether an extra portion is selected.
     *
     * @return true if the topping has an extra portion
     */
    public boolean isExtra() {
        return extra;
    }

    /**
     * Updates the extra portion option for the topping.
     *
     * @param extra whether an extra portion is selected
     */
    public void setExtra(boolean extra) {
        this.extra = extra;
    }

    /**
     * Calculates the topping price based on the pizza size,
     * category, and extra portion option.
     *
     * @param size the size of the pizza
     * @return the total topping price
     */
    public BigDecimal getPrice(Pizza.Size size) {
        return category.getPrice(size, extra);
    }

    /**
     * Defines the available topping categories and their
     * size-based pricing rules for regular and extra portions.
     */
    public enum Category {

        MEAT(
                new String[]{"1.00", "2.00", "3.00"},
                new String[]{"0.50", "1.00", "1.50"}
        ),

        CHEESE(
                new String[]{"0.75", "1.50", "2.25"},
                new String[]{"0.30", "0.60", "0.90"}
        ),

        REGULAR(
                new String[]{"0.00", "0.00", "0.00"},
                new String[]{"0.00", "0.00", "0.00"}
        );

        private final BigDecimal[] regularPrices;
        private final BigDecimal[] extraPrices;

        /**
         * Initializes the regular and extra portion prices
         * by converting String values into BigDecimal values.
         *
         * @param regular the regular prices for each pizza size
         * @param extra the additional prices for extra portions
         */
        Category(String[] regular, String[] extra) {

            this.regularPrices = new BigDecimal[regular.length];
            this.extraPrices = new BigDecimal[extra.length];

            for (int i = 0; i < regular.length; i++) {
                this.regularPrices[i] = new BigDecimal(regular[i]);
                this.extraPrices[i] = new BigDecimal(extra[i]);
            }
        }

        /**
         * Returns the regular topping price for the selected size.
         *
         * @param size the size of the pizza
         * @return the regular topping price
         */
        public BigDecimal getPrice(Pizza.Size size) {
            return regularPrices[size.ordinal()];
        }

        /**
         * Calculates the topping price and adds the extra portion
         * charge when an extra portion is selected.
         *
         * @param size the size of the pizza
         * @param extra whether an extra portion is selected
         * @return the total topping price
         */
        public BigDecimal getPrice(Pizza.Size size, boolean extra) {

            BigDecimal price = getPrice(size);

            if (extra) {
                price = price.add(extraPrices[size.ordinal()]);
            }

            return price;
        }
    }
}