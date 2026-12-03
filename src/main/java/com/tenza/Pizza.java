package com.tenza;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Represents a customizable pizza with a size, crust, toppings,
 * sauces, sides, and an optional stuffed crust.
 * Extends Product to reuse common product functionality
 * while providing pizza-specific pricing and descriptions.
 */
public class Pizza extends Product {

    private Size size;
    private Crust crust;
    private List<Topping> toppings;
    private List<Sauce> sauces;
    private List<Side> sides;
    private boolean stuffedCrust;

    /**
     * Creates a custom pizza with the selected size and crust.
     *
     * @param size the selected pizza size
     * @param crust the selected crust type
     */
    public Pizza(Size size, Crust crust) {
        this("Custom Pizza", size, crust);
    }

    /**
     * Initializes a named pizza and its customization options.
     * Allows subclasses to create pizzas with their own names.
     *
     * @param name the name of the pizza
     * @param size the selected pizza size
     * @param crust the selected crust type
     */
    protected Pizza(String name, Size size, Crust crust) {
        super(name);
        this.size = size;
        this.crust = crust;
        this.toppings = new ArrayList<>();
        this.sauces = new ArrayList<>();
        this.sides = new ArrayList<>();
        this.stuffedCrust = false;
    }

    /**
     * Returns the current pizza size.
     *
     * @return the pizza size
     */
    public Size getSize() {
        return size;
    }

    /**
     * Returns the selected crust type.
     *
     * @return the pizza crust
     */
    public Crust getCrust() {
        return crust;
    }

    /**
     * Returns a shallow copy of the toppings list to prevent
     * direct structural changes to the original collection.
     *
     * @return a copy of the toppings list
     */
    public List<Topping> getToppings() {
        return new ArrayList<>(toppings);
    }

    /**
     * Returns a copy of the selected sauces.
     *
     * @return a copy of the sauces list
     */
    public List<Sauce> getSauces() {
        return new ArrayList<>(sauces);
    }

    /**
     * Returns a copy of the selected sides.
     *
     * @return a copy of the sides list
     */
    public List<Side> getSides() {
        return new ArrayList<>(sides);
    }

    /**
     * Checks whether the pizza has a stuffed crust.
     *
     * @return true if stuffed crust is selected
     */
    public boolean isStuffedCrust() {
        return stuffedCrust;
    }

    /**
     * Updates the size of the pizza.
     *
     * @param size the new pizza size
     */
    public void setSize(Size size) {
        this.size = size;
    }

    /**
     * Updates the crust type.
     *
     * @param crust the new crust type
     */
    public void setCrust(Crust crust) {
        this.crust = crust;
    }

    /**
     * Updates the stuffed crust option.
     *
     * @param stuffedCrust whether the crust should be stuffed
     */
    public void setStuffedCrust(boolean stuffedCrust) {
        this.stuffedCrust = stuffedCrust;
    }

    /**
     * Adds a topping to the pizza.
     *
     * @param topping the topping to add
     */
    public void addTopping(Topping topping) {
        toppings.add(topping);
    }

    /**
     * Removes a topping from the pizza if it is present.
     *
     * @param topping the topping to remove
     */
    public void removeTopping(Topping topping) {
        toppings.remove(topping);
    }

    /**
     * Adds a sauce to the pizza.
     *
     * @param sauce the sauce to add
     */
    public void addSauce(Sauce sauce) {
        sauces.add(sauce);
    }

    /**
     * Removes a sauce from the pizza if it is present.
     *
     * @param sauce the sauce to remove
     */
    public void removeSauce(Sauce sauce) {
        sauces.remove(sauce);
    }

    /**
     * Adds a side to the pizza.
     *
     * @param side the side to add
     */
    public void addSide(Side side) {
        sides.add(side);
    }

    /**
     * Removes a side from the pizza if it is present.
     *
     * @param side the side to remove
     */
    public void removeSide(Side side) {
        sides.remove(side);
    }

    /**
     * Calculates the total pizza price by adding the base price
     * to the cost of all selected toppings.
     * Uses streams to calculate and combine topping prices.
     *
     * @return the total pizza price
     */
    @Override
    public BigDecimal getPrice() {

        BigDecimal toppingTotal = toppings.stream()
                .map(topping -> topping.getPrice(size))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return size.getBasePrice().add(toppingTotal);
    }

    /**
     * Generates a formatted description of the pizza,
     * including its customization options and total price.
     * Uses streams to combine topping, sauce, and side names.
     *
     * @return the complete pizza description
     */
    @Override
    public String getDescription() {

        String toppingNames = toppings.stream()
                .map(topping -> topping.getName()
                        + (topping.isExtra() ? " (Extra)" : ""))
                .collect(Collectors.joining(", "));

        String sauceNames = sauces.stream()
                .map(Sauce::getDisplayName)
                .collect(Collectors.joining(", "));

        String sideNames = sides.stream()
                .map(Side::getDisplayName)
                .collect(Collectors.joining(", "));

        return getName() + "\n"
                + "Size: " + size.name()
                + " (" + size.getInches() + " inches)\n"
                + "Crust: " + crust.getDisplayName() + "\n"
                + "Stuffed Crust: "
                + (stuffedCrust ? "Yes" : "No") + "\n"
                + "Toppings: "
                + (toppings.isEmpty() ? "None" : toppingNames) + "\n"
                + "Sauces: "
                + (sauces.isEmpty() ? "None" : sauceNames) + "\n"
                + "Sides: "
                + (sides.isEmpty() ? "None" : sideNames) + "\n"
                + "Price: $" + getPrice();
    }

    /**
     * Defines the available pizza sizes along with their
     * dimensions and base prices.
     */
    public enum Size {

        PERSONAL(8, "8.50"),
        MEDIUM(12, "12.00"),
        LARGE(16, "16.50");

        private final int inches;
        private final BigDecimal basePrice;

        /**
         * Initializes a pizza size with its dimensions and price.
         *
         * @param inches the pizza diameter in inches
         * @param basePrice the starting price of the pizza
         */
        Size(int inches, String basePrice) {
            this.inches = inches;
            this.basePrice = new BigDecimal(basePrice);
        }

        /**
         * Returns the pizza diameter.
         *
         * @return the diameter in inches
         */
        public int getInches() {
            return inches;
        }

        /**
         * Returns the base price of the selected size.
         *
         * @return the base price
         */
        public BigDecimal getBasePrice() {
            return basePrice;
        }
    }

    /**
     * Defines the available pizza crust options.
     */
    public enum Crust {

        THIN("Thin"),
        REGULAR("Regular"),
        THICK("Thick"),
        CAULIFLOWER("Cauliflower");

        private final String displayName;

        /**
         * Initializes a crust option with its display name.
         *
         * @param displayName the customer-friendly crust name
         */
        Crust(String displayName) {
            this.displayName = displayName;
        }

        /**
         * Returns the display name of the crust.
         *
         * @return the crust display name
         */
        public String getDisplayName() {
            return displayName;
        }
    }

    /**
     * Defines the available pizza sauce options.
     */
    public enum Sauce {

        MARINARA("Marinara"),
        ALFREDO("Alfredo"),
        PESTO("Pesto"),
        BBQ("BBQ"),
        BUFFALO("Buffalo"),
        OLIVE_OIL("Olive Oil");

        private final String displayName;

        /**
         * Initializes a sauce option with its display name.
         *
         * @param displayName the customer-friendly sauce name
         */
        Sauce(String displayName) {
            this.displayName = displayName;
        }

        /**
         * Returns the display name of the sauce.
         *
         * @return the sauce display name
         */
        public String getDisplayName() {
            return displayName;
        }
    }

    /**
     * Defines the available complimentary pizza sides.
     */
    public enum Side {

        RED_PEPPER("Red Pepper"),
        PARMESAN("Parmesan");

        private final String displayName;

        /**
         * Initializes a side option with its display name.
         *
         * @param displayName the customer-friendly side name
         */
        Side(String displayName) {
            this.displayName = displayName;
        }

        /**
         * Returns the display name of the side.
         *
         * @return the side display name
         */
        public String getDisplayName() {
            return displayName;
        }
    }
}