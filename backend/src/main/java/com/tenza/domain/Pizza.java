package com.tenza.domain;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public class Pizza extends Product {

    // Instance variables
    private Size size;
    private Crust crust;
    private List<Topping> toppings;
    private List<Sauce> sauces;
    private List<Side> sides;
    private boolean stuffedCrust;

    // Constructors
    public Pizza(Size size, Crust crust) {
        this("Custom Pizza", size, crust);
    }

    protected Pizza(String name, Size size, Crust crust) {
        super(name);
        this.size = size;
        this.crust = crust;
        this.toppings = new ArrayList<>();
        this.sauces = new ArrayList<>();
        this.sides = new ArrayList<>();
        this.stuffedCrust = false;
    }

    // Getters
    public Size getSize() {
        return size;
    }

    public Crust getCrust() {
        return crust;
    }

    public List<Topping> getToppings() {
        return new ArrayList<>(toppings);
    }

    public List<Sauce> getSauces() {
        return new ArrayList<>(sauces);
    }

    public List<Side> getSides() {
        return new ArrayList<>(sides);
    }

    public boolean isStuffedCrust() {
        return stuffedCrust;
    }

    // Setters
    public void setSize(Size size) {
        this.size = size;
    }

    public void setCrust(Crust crust) {
        this.crust = crust;
    }

    public void setStuffedCrust(boolean stuffedCrust) {
        this.stuffedCrust = stuffedCrust;
    }

    // Manage toppings
    public void addTopping(Topping topping) {
        toppings.add(topping);
    }

    public void removeTopping(Topping topping) {
        toppings.remove(topping);
    }

    // Manage sauces
    public void addSauce(Sauce sauce) {
        sauces.add(sauce);
    }

    public void removeSauce(Sauce sauce) {
        sauces.remove(sauce);
    }

    // Manage sides
    public void addSide(Side side) {
        sides.add(side);
    }

    public void removeSide(Side side) {
        sides.remove(side);
    }

    // Calculate price using lambda and method reference
    @Override
    public BigDecimal getPrice() {

        BigDecimal toppingTotal = toppings.stream()
                .map(topping -> topping.getPrice(size))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return size.getBasePrice().add(toppingTotal);
    }

    // Generate description using Stream API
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

    // Pizza size enum
    public enum Size {

        PERSONAL(8, "8.50"),
        MEDIUM(12, "12.00"),
        LARGE(16, "16.50");

        private final int inches;
        private final BigDecimal basePrice;

        Size(int inches, String basePrice) {
            this.inches = inches;
            this.basePrice = new BigDecimal(basePrice);
        }

        public int getInches() {
            return inches;
        }

        public BigDecimal getBasePrice() {
            return basePrice;
        }
    }

    // Crust enum
    public enum Crust {

        THIN("Thin"),
        REGULAR("Regular"),
        THICK("Thick"),
        CAULIFLOWER("Cauliflower"),
        WHOLE_WHEAT("Whole Wheat");

        private final String displayName;

        Crust(String displayName) {
            this.displayName = displayName;
        }

        public String getDisplayName() {
            return displayName;
        }
    }

    // Sauce enum
    public enum Sauce {

        MARINARA("Marinara"),
        ALFREDO("Alfredo"),
        PESTO("Pesto"),
        BBQ("BBQ"),
        BUFFALO("Buffalo"),
        OLIVE_OIL("Olive Oil");

        private final String displayName;

        Sauce(String displayName) {
            this.displayName = displayName;
        }

        public String getDisplayName() {
            return displayName;
        }
    }

    // Side enum
    public enum Side {

        RED_PEPPER("Red Pepper"),
        PARMESAN("Parmesan");

        private final String displayName;

        Side(String displayName) {
            this.displayName = displayName;
        }

        public String getDisplayName() {
            return displayName;
        }
    }
}